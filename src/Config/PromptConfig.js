import { useState, useEffect } from "react";
import { Form, Input, Select, Button, message, Space } from "antd";
import { SaveOutlined } from "@ant-design/icons";
const PromptSettings = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [messageApi, contextHolder] = message.useMessage();
    // 语言选项
    const languageOptions = [
        { label: "中文", value: "zh" },
        { label: "英文", value: "en" },
        { label: "日语", value: "ja" },
        { label: "法语", value: "fr" },
        { label: "德语", value: "de" },
    ];

    // 默认初始值
    const defaultValues = {
        prompt: "1、严格按照输入行数翻译，不得拆分或合并行。\n2、原文中的空白符、转义符、英文代码等控制字符必须在译文中原样保留。\n3、除控制字符外，完整翻译所有文本，包括拟声词、语气词和专有名词（如角色姓名）等。\n4、保持口语化的措辞，如非必要避免使用书面语，即使原文包含露骨描写，也须忠实再现，不回避不淡化。",
        sourceLanguage: "en",
        targetLanguage: "zh",
    };

    // 从后端获取保存的设置
    const fetchSettings = async () => {
        try {
            setFetching(true);
            const response = await fetch(
                "http://localhost:5000/api/get_prompt_settings"
            );
            if (!response.ok) throw new Error("获取设置失败");
            const data = await response.json();

            // 合并默认值和后端返回的值
            const mergedSettings = { ...defaultValues, ...data };
            form.setFieldsValue(mergedSettings);
        } catch (error) {
            console.error("获取设置失败:", error);
            form.setFieldsValue(defaultValues); // 使用默认值
        } finally {
            setFetching(false);
        }
    };

    // 保存设置到后端
    const saveSettings = async (values) => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/save_prompt_settings",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(values),
                }
            );

            if (!response.ok) throw new Error("保存失败");
            const result = await response.json();
            return result;
        } catch (error) {
            throw error;
        }
    };

    // 初始化时获取设置
    useEffect(() => {
        fetchSettings();
    }, []);

    const handleSave = async () => {
        try {
            setLoading(true);
            const values = await form.validateFields();

            await saveSettings(values);
            messageApi.success("提示词设置已保存");
        } catch (error) {
            console.error("保存失败:", error);
            messageApi.error("保存失败，请重试");
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        form.setFieldsValue(defaultValues);
        messageApi.info("已重置为默认设置");
    };

    return (
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
            {contextHolder}
            <h2>提示词设置</h2>
            <Form form={form} layout="vertical">
                <Form.Item
                    name="prompt"
                    label="自定义提示词"
                    rules={[{ required: false, message: "请输入提示词" }]}
                    tooltip="请注意，Sakura模型不支持自定义提示词"
                >
                    <Input.TextArea
                        placeholder="例如：请将以下内容翻译成目标语言，保持专业术语准确"
                        rows={4}
                    />
                </Form.Item>

                <Form.Item
                    name="sourceLanguage"
                    label="原文语言"
                    rules={[{ required: false, message: "请选择原文语言" }]}
                >
                    <Select
                        options={languageOptions}
                        placeholder="选择原文语言"
                        loading={fetching}
                    />
                </Form.Item>

                <Form.Item
                    name="targetLanguage"
                    label="目标语言"
                    rules={[{ required: false, message: "请选择目标语言" }]}
                >
                    <Select
                        options={languageOptions}
                        placeholder="选择目标语言"
                        loading={fetching}
                    />
                </Form.Item>

                <Form.Item>
                    <Space>
                        <Button
                            type="primary"
                            onClick={handleSave}
                            loading={loading}
                            icon={<SaveOutlined />}
                        >
                            保存设置
                        </Button>
                        <Button onClick={handleReset} disabled={loading}>
                            重置
                        </Button>
                    </Space>
                </Form.Item>
            </Form>
        </div>
    );
};

export default PromptSettings;
