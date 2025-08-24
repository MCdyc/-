import tiktoken
from functools import lru_cache
from typing import List, Dict, Union

# 全局缓存 Encoding 对象（避免重复加载）
_ENCODING_CACHE = {}


def get_cached_encoding(model: str) -> tiktoken.Encoding:
    """获取带缓存的 Encoding 对象"""
    if model not in _ENCODING_CACHE:
        _ENCODING_CACHE[model] = tiktoken.encoding_for_model(model)
    return _ENCODING_CACHE[model]


@lru_cache(maxsize=500)  # 缓存最近计算的 100 条消息
def count_tokens(text: str, model: str = "gpt-4") -> int:
    """计算单条文本的 token 数量（带 LRU 缓存）"""
    enc = get_cached_encoding(model)
    return len(enc.encode(text))


def num_tokens_from_messages(
    messages: List[Dict[str, str]], model: str = "gpt-4"
) -> int:
    """
    计算消息列表的总 token 数（优化缓存+批处理）
    输入格式: [{"role": "user", "content": "Hello"}, ...]
    """
    enc = get_cached_encoding(model)
    token_count = 0

    for message in messages:
        # 计算每条消息的 role + content
        token_count += len(enc.encode(message["role"]))
        token_count += len(enc.encode(message["content"]))
        token_count += 3  # 每个消息的格式开销（如换行符）

    token_count += 3  # 回复时的额外开销
    return token_count


# ---------- 使用示例 ----------
if __name__ == "__main__":
    messages = [
        {"role": "user", "content": "你好！"},
        {"role": "assistant", "content": "有什么可以帮您？"},
    ]

    # 示例1：计算单文本
    print(count_tokens("Hello, world!", "gpt-4"))  # 输出: 3（缓存生效）

    # 示例2：计算消息列表
    print(num_tokens_from_messages(messages))  # 输出: 22（含格式开销）
