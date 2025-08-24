import openai
from rich import print
import json
import os
import tiktoken
from tokencal import count_tokens, num_tokens_from_messages
from concurrent.futures import ThreadPoolExecutor, as_completed
import re
from tenacity import retry, stop_after_attempt, wait_exponential


class TranslationProcessor:
    def __init__(self):
        self.load_configs()
        self.executor = ThreadPoolExecutor(max_workers=5)  # 可调整线程数

    def load_configs(self):
        """加载所有配置文件"""
        with open("config/task_config.json", "r", encoding="utf-8") as f:
            self.task_config = json.load(f)
        with open("config/apis_config.json", "r", encoding="utf-8") as f:
            self.apis_config = json.load(f)
        with open("config/prompt_config.json", "r", encoding="utf-8") as f:
            self.prompt_config = json.load(f).get("settings", {})

        self.max_tokens = self.task_config.get("maxTokens", 512)
        self.request_timeout = self.task_config.get("requestTimeout", 60)
        self.LLMtype = self.task_config.get("type", "openai").lower()
        self.active_api = next((api for api in self.apis_config if api["active"]), None)

        if not self.active_api:
            raise ValueError("未找到激活的API配置")

    def translate_text(self, data):
        """
        主翻译函数：多线程处理翻译任务
        """
        print("[配置检查] 原始数据:", data)
        print("[配置检查] 任务配置:", self.task_config)
        print("[配置检查] API配置:", self.active_api)
        print("[配置检查] 提示词配置:", self.prompt_config)

        # 准备翻译任务
        text_chunks = self.prepare_translation_chunks(data, self.max_tokens)
        print(f"[预处理] 共生成 {len(text_chunks)} 个文本块")

        # 提交所有翻译任务到线程池
        futures = []
        for chunk in text_chunks:
            future = self.executor.submit(
                self.process_chunk_with_llm,
                chunk=chunk,
                api_config=self.active_api,
                prompt_template=self.prompt_config.get("prompt"),
                source_lang=self.prompt_config.get("sourceLang", "en"),
                target_lang=self.prompt_config.get("targetLang", "zh"),
                max_tokens=self.max_tokens,
                timeout=self.request_timeout,
                base_url=self.active_api.get("baseUrl", ""),
                model_name=self.active_api.get("modelname", "gpt-3.5-turbo"),
                type=self.LLMtype,
            )
            futures.append(future)

        # 收集所有结果
        translated_results = {}
        for future in as_completed(futures):
            try:
                chunk_result = future.result()
                translated_results.update(chunk_result)
            except Exception as e:
                print(f"[错误] 翻译块处理失败: {str(e)}")

        # 更新原始数据
        updated_data = self.update_translation_results(data, translated_results)
        return updated_data

    def prepare_translation_chunks(self, data, max_tokens):
        """同原版，略"""
        text_chunks = []
        current_chunk = []
        current_token_count = 0

        for item in data:
            for content in item.get("dataSource", []):
                if content.get("translated_text"):
                    continue

                source_text = content.get("source_text", "")
                token_count = count_tokens(source_text)

                if token_count + current_token_count > max_tokens:
                    if current_chunk:
                        text_chunks.append(current_chunk)
                        current_chunk = []
                        current_token_count = 0

                current_chunk.append(source_text)
                current_token_count += token_count

        if current_chunk:
            text_chunks.append(current_chunk)

        return text_chunks

    def process_chunk_with_llm(self, **kwargs):
        """
        处理单个文本块的翻译（线程安全）
        """
        chunk = kwargs["chunk"]
        messages, index_map = self.message_processor(
            chunk=chunk,
            prompt=kwargs["prompt_template"],
            type=kwargs["type"],
        )

        response = self.handle_openai_request(
            api_key=kwargs["api_config"]["apiKey"],
            model_name=kwargs["model_name"],
            messages=messages,
            max_tokens=kwargs["max_tokens"],
            timeout=kwargs["timeout"],
            base_url=kwargs["base_url"],
        )
        print(f"[发送信息]: {messages}")
        print(f"[翻译完成] 文本块翻译结果: {response}")
        return self.parse_translation_response(response, index_map)

    def message_processor(self, chunk, prompt, type):
        """同原版，略"""
        indexed_chunk = []
        index_map = {}

        for idx, text in enumerate(chunk):
            numbered_text = f"{idx + 1}. {text}"
            indexed_chunk.append(numbered_text)
            index_map[idx + 1] = text

        raw_text = "\n".join(indexed_chunk)

        if type == "openai":
            prefix = "将以下文本从{source_language}翻译成{target_language}:\n".format(
                source_language=self.prompt_config.get("sourceLanguage", "en"),
                target_language=self.prompt_config.get("targetLanguage", "zh"),
            )
            suffix = "### 请注意，翻译时请保持原文的序号不变。翻译内容以如下方式给出<textarea>\n1.翻译内容\n2.翻译内容\n</textarea>"
            prompt = prefix + "\n" + prompt + "\n" + suffix
            messages = [
                {
                    "role": "system",
                    "content": prompt + "\n以下是待翻译的文本(请严格保持序号不变):",
                },
                {"role": "user", "content": raw_text},
            ]
        elif type == "sakura":
            messages = [
                {
                    "role": "user",
                    "content": "你是一个轻小说翻译模型，可以流畅通顺地以日本轻小说的风格将日文翻译成简体中文，并联系上下文正确使用人称代词，不擅自添加原文中没有的代词。",
                },
                {
                    "role": "user",
                    "content": "将下面的日文文本翻译成中文(请严格保持每行开头的序号不变):\n"
                    + raw_text
                    + "\n"
                    + "/no_think",
                },
            ]

        return messages, index_map

    @retry(
        stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=4, max=10)
    )
    def handle_openai_request(
        self, api_key, model_name, messages, max_tokens, timeout, base_url=""
    ):
        """同原版，略"""
        client = openai.OpenAI(api_key=api_key, base_url=base_url if base_url else None)
        with open("response_log.txt", "a", encoding="utf-8") as log_file:
            log_file.write(f"Messages: {messages}\n")
        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=messages,
                max_tokens=max_tokens * 10,
                timeout=timeout,
            )
            with open("response_log.txt", "a", encoding="utf-8") as log_file:
                log_file.write(f"Response: {response}\n")
            return response.choices[0].message.content
        except Exception as e:
            print(f"[API错误] OpenAI请求失败: {str(e)}")
            raise

    def parse_translation_response(self, response_text, index_map):
        """解析翻译响应"""
        translated_items = {}

        # 更健壮的解析逻辑
        textarea_contents = re.findall(
            r"<textarea.*?>(.*?)</textarea>", response_text, re.DOTALL
        )

        pattern = re.compile(r"^(\d+)\.\s*(.*)$", re.MULTILINE)
        print(f"[解析响应] 找到 {len(textarea_contents)} 个 <textarea> 内容块")
        print(textarea_contents)
        if len(textarea_contents) == 0:
            textarea_contents.append(response_text)
        for match in pattern.finditer(textarea_contents[-1]):
            try:
                num = int(match.group(1))
                text = match.group(2).strip()
                if num in index_map:
                    translated_items[index_map[num]] = text
            except (ValueError, IndexError):
                continue

        return translated_items

    def update_translation_results(self, original_data, translated_texts):
        """同原版，略"""
        text_index = 0
        for item in original_data:
            for content in item.get("dataSource", []):
                source_text = content.get("source_text", "")
                if source_text in translated_texts:
                    content["translated_text"] = translated_texts[source_text]
                    text_index += 1

        print(f"[数据更新] 共更新 {text_index} 条翻译记录")
        return original_data


# 使用示例
if __name__ == "__main__":
    processor = TranslationProcessor()
    data = []
    with open("1.json", "r", encoding="utf-8") as f:
        data.append({"dataSource": json.load(f)})
    print("原始数据:", data)
    translated_data = processor.translate_text(data)

    with open("output_data.json", "w", encoding="utf-8") as f:
        json.dump(translated_data, f, ensure_ascii=False, indent=2)
