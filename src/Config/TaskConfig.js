import React, { useState } from "react";
import {
    Layout,
    Typography,
    Card,
    Form,
    InputNumber,
    Button,
    Space,
    Divider,
    Alert,
    Switch,
    message,
} from "antd";
import {
    SettingOutlined,
    SaveOutlined,
    ClockCircleOutlined,
    SyncOutlined,
    NumberOutlined,
} from "@ant-design/icons";
import axios from "axios";

const { Header, Content } = Layout;
const { Title, Text } = Typography;

// 初始任务设置
const fetchTaskConfig = async () => {
    try {
        const response = await axios.get(
            "http://localhost:5000/api/get_taskconfig"
        );
        return response.data;
    } catch (error) {
        console.error("Error fetching task config:", error);
        // 如果请求失败，返回默认值
        return {
            maxTokens: 512,
            concurrentTasks: 10,
            requestTimeout: 60,
            maxRounds: 3,
            enableLogging: false,
        };
    }
};
// 初始化 initialSettings
const initialSettings = await fetchTaskConfig();

const TaskSettings = () => {
    const [settings, setSettings] = useState(initialSettings);
    const [form] = Form.useForm();
    const [isSaving, setIsSaving] = useState(false);
    const [messageApi, contextHolder] = message.useMessage();
    // 保存设置

    const handleSave = async () => {
        try {
            setIsSaving(true);
            const values = await form.validateFields();
            setSettings(values);
            // 将验证通过的普通数据对象发送给后端，避免传入事件或 DOM
            await saveSettings(values);
        } catch (error) {
            console.error("验证失败:", error);
        } finally {
            setIsSaving(false);
        }
    };

    const saveSettings = async (settings) => {
        try {
            const response = await axios.post(
                "http://localhost:5000/api/save_taskconfig",
                settings
            );
            console.log("保存响应:", response.data);
            if (response.data && response.data.status === "success") {
                messageApi.success("任务设置已保存");
            } else {
                messageApi.success("任务设置已保存");
            }
        } catch (error) {
            console.error("错误", settings);
            console.error("Error saving task config:", error);
            messageApi.error("保存任务设置失败，请稍后重试");
        }
    };
    // 重置设置
    const handleReset = () => {
        form.setFieldsValue(initialSettings);
    };
    const SaveTaskconfig = () => {};
    return (
        <Layout style={{ minHeight: "calc(100vh-64px)" }}>
            {contextHolder}
            <Header style={{ background: "#fff", padding: "0 24px" }}>
                <Title level={4} style={{ margin: "16px 0" }}>
                    <Space>
                        <SettingOutlined />
                        <span>任务设置</span>
                    </Space>
                </Title>
            </Header>
            <Content style={{ padding: "24px" }}>
                <Card>
                    <Alert
                        message="任务设置将影响所有任务的执行行为，请谨慎修改"
                        type="info"
                        showIcon
                        style={{ marginBottom: 24 }}
                    />

                    <Form
                        form={form}
                        layout="vertical"
                        initialValues={settings}
                        onFinish={handleSave}
                    >
                        <Divider orientation="left">基础设置</Divider>

                        <Form.Item
                            name="maxTokens"
                            label={
                                <Space>
                                    <NumberOutlined />
                                    <span>Token数量限制</span>
                                </Space>
                            }
                            tooltip="单个任务允许使用的最大Token数量"
                            rules={[
                                {
                                    required: true,
                                    message: "请输入Token数量限制",
                                },
                                {
                                    type: "number",
                                    min: 100,
                                    max: 100000,
                                    message: "请输入100-100000之间的数字",
                                },
                            ]}
                        >
                            <InputNumber
                                style={{ width: "100%" }}
                                min={100}
                                max={100000}
                                step={128}
                                addonAfter="tokens"
                            />
                        </Form.Item>

                        <Form.Item
                            name="concurrentTasks"
                            label={
                                <Space>
                                    <SyncOutlined />
                                    <span>并发任务数</span>
                                </Space>
                            }
                            tooltip="系统同时执行的最大任务数量,0表示自动调整"
                            rules={[
                                { required: true, message: "请输入并发任务数" },
                                {
                                    type: "number",
                                    min: 0,
                                    max: 100,
                                    message: "请输入0-100之间的数字",
                                },
                            ]}
                        >
                            <InputNumber
                                style={{ width: "100%" }}
                                min={0}
                                max={100}
                                addonAfter="个任务"
                            />
                        </Form.Item>

                        <Form.Item
                            name="requestTimeout"
                            label={
                                <Space>
                                    <ClockCircleOutlined />
                                    <span>请求超时时间</span>
                                </Space>
                            }
                            tooltip="单个请求的最大等待时间(秒)"
                            rules={[
                                { required: true, message: "请输入超时时间" },
                                {
                                    type: "number",
                                    min: 5,
                                    max: 600,
                                    message: "请输入5-600之间的数字",
                                },
                            ]}
                        >
                            <InputNumber
                                style={{ width: "100%" }}
                                min={5}
                                max={600}
                                addonAfter="秒"
                            />
                        </Form.Item>

                        <Form.Item
                            name="maxRounds"
                            label="任务流程最大轮次"
                            tooltip="任务流程允许的最大重试轮次"
                            rules={[
                                { required: true, message: "请输入最大轮次" },
                                {
                                    type: "number",
                                    min: 1,
                                    max: 20,
                                    message: "请输入1-20之间的数字",
                                },
                            ]}
                        >
                            <InputNumber
                                style={{ width: "100%" }}
                                min={1}
                                max={20}
                                addonAfter="轮"
                            />
                        </Form.Item>

                        <Form.Item style={{ marginTop: 32 }}>
                            <Space>
                                <Button
                                    type="primary"
                                    icon={<SaveOutlined />}
                                    htmlType="submit"
                                    loading={isSaving}
                                >
                                    保存设置
                                </Button>
                                <Button onClick={handleReset}>恢复默认</Button>
                            </Space>
                        </Form.Item>
                    </Form>
                </Card>
            </Content>
        </Layout>
    );
};

export default TaskSettings;
