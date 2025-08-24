import React, { useState, useRef } from "react";
import {
    Layout,
    Typography,
    Card,
    Table,
    Dropdown,
    Button,
    Form,
    Input,
    Space,
    Modal,
    message,
    Tag,
    Divider,
    Select,
} from "antd";
import {
    ApiOutlined,
    PlusOutlined,
    EditOutlined,
    CheckOutlined,
    DeleteOutlined,
    MoreOutlined,
    CheckCircleOutlined,
} from "@ant-design/icons";

import axios from "axios";
const { Header, Content } = Layout;
const { Title, Text } = Typography;

// 初始API数据
const resetApis = [
    {
        id: "1",
        name: "OpenAI官方",
        baseUrl: "https://api.openai.com/v1",
        apiKey: "sk-*****",
        active: true,
        type: "openai",
        modelname: "gpt-3.5-turbo",
    },
    {
        id: "2",
        name: "本地Sakura",
        baseUrl: "http://localhost:8080/api",
        apiKey: "",
        active: false,
        type: "sakura",
        modelname: "sakura-1",
    },
    {
        id: "3",
        name: "Google Gemini",
        baseUrl: "https://generativelanguage.googleapis.com/v1beta",
        apiKey: "AIza*****",
        active: false,
        type: "google",
        modelname: "gemini-1.5-pro",
    },
];

const fetchApisConfig = async () => {
    try {
        const response = await axios.get(
            "http://localhost:5000/api/get_apisconfig"
        );
        const result = response.data;
        return result;
    } catch (error) {
        console.error("Error fetching task config:", error);
        // 如果请求失败，返回默认值
        return resetApis;
    }
};
// 初始化 initialSettings
const initialApis = await fetchApisConfig();

const InterfaceManager = () => {
    const [apis, setApis] = useState(initialApis);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingApi, setEditingApi] = useState(null);
    const [form] = Form.useForm();
    const [messageApi, contextHolder] = message.useMessage();
    // 导入导出相关
    const fileInputRef = useRef(null);
    const [importModalVisible, setImportModalVisible] = useState(false);
    const [importText, setImportText] = useState("");

    // 控制 Modal 的 OK 按钮是否可点
    const [okDisabled, setOkDisabled] = useState(true);
    // 校验表单必填字段是否都有值
    const checkFormValid = () => {
        const { name, type, baseUrl } = form.getFieldsValue();
        setOkDisabled(!(name && type && baseUrl));
    };
    // 导出配置为 JSON 下载
    const exportConfig = () => {
        try {
            const dataStr = JSON.stringify(apis, null, 2);
            const blob = new Blob([dataStr], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "apis-config.json";
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            messageApi.success("导出成功");
        } catch (e) {
            messageApi.error("导出失败");
        }
    };

    // 触发文件选择
    const onClickImport = () => {
        if (fileInputRef.current) fileInputRef.current.click();
    };

    // 处理文件导入
    const handleFileChange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const parsed = JSON.parse(ev.target.result);
                if (!Array.isArray(parsed))
                    throw new Error("格式错误：需要数组");
                setApis(parsed);
                messageApi.success("导入成功");
            } catch (err) {
                messageApi.error("导入失败：JSON 格式不正确");
            } finally {
                e.target.value = null;
            }
        };
        reader.readAsText(file, "utf-8");
    };

    // 从粘贴文本导入（备用）
    const handleImportFromText = () => {
        try {
            const parsed = JSON.parse(importText);
            if (!Array.isArray(parsed)) throw new Error("格式错误：需要数组");
            setApis(parsed);
            setImportModalVisible(false);
            setImportText("");
            messageApi.success("导入成功");
        } catch (err) {
            messageApi.error("导入失败：JSON 格式不正确");
        }
    };

    // 激活API
    const activateApi = (id) => {
        setApis(
            apis.map((api) => ({
                ...api,
                active: api.id === id,
            }))
        );
        saveConfig(false); // 不显示成功消息
        messageApi.success("接口已激活");
    };

    // 编辑API
    const editApi = (api) => {
        setEditingApi(api);
        form.setFieldsValue(api);
        checkFormValid();
        setIsModalVisible(true);
    };

    // 删除API
    const deleteApi = (id) => {
        setApis(apis.filter((api) => api.id !== id));
        messageApi.success("接口已删除");
    };

    // 测试API
    const testApi = (api) => {
        // 这里应该是实际的测试逻辑
        messageApi.info(`正在测试接口: ${api.name}`);
    };

    // 提交表单
    const handleSubmit = () => {
        form.validateFields().then((values) => {
            if (editingApi) {
                // 更新现有API
                setApis(
                    apis.map((api) =>
                        api.id === editingApi.id ? { ...api, ...values } : api
                    )
                );
                messageApi.success("接口更新成功");
            } else {
                // 添加新API
                const newApi = {
                    ...values,
                    id: Date.now().toString(),
                    active: false,
                };
                setApis([...apis, newApi]);
                messageApi.success("接口添加成功");
            }
            setIsModalVisible(false);
            form.resetFields();
            setOkDisabled(true);
            setEditingApi(null);
        });
    };
    const saveConfig = async (e = true) => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/save_apis_config",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(apis),
                }
            );
            const result = await response.json();
            if (result.status !== "success") {
                messageApi.error("保存失败");
                return;
            }
            if (e) messageApi.success("保存成功");
        } catch (e) {
            messageApi.error("保存失败");
        }
    };
    // 操作菜单
    const getActionsMenu = (api) => ({
        items: [
            {
                key: "activate",
                label: "激活",
                icon: <CheckCircleOutlined />,
                onClick: () => activateApi(api.id),
                disabled: api.active,
            },
            {
                key: "edit",
                label: "编辑",
                icon: <EditOutlined />,
                onClick: () => editApi(api),
            },
            {
                key: "test",
                label: "测试",
                icon: <CheckOutlined />,
                onClick: () => testApi(api),
            },
            {
                type: "divider",
            },
            {
                key: "delete",
                label: "删除",
                icon: <DeleteOutlined />,
                danger: true,
                onClick: () => deleteApi(api.id),
            },
        ],
    });

    // 表格列定义
    const columns = [
        {
            title: "名称",
            dataIndex: "name",
            key: "name",
            render: (text, record) => (
                <Space>
                    <Text strong>{text}</Text>
                    {record.active && <Tag color="green">使用中</Tag>}
                    <Tag color={getTypeColor(record.type)}>
                        {getTypeName(record.type)}
                    </Tag>
                </Space>
            ),
        },
        {
            title: "接口地址",
            dataIndex: "baseUrl",
            key: "baseUrl",
            ellipsis: true,
        },
        {
            title: "操作",
            key: "actions",
            width: 100,
            render: (_, record) => (
                <Dropdown menu={getActionsMenu(record)} trigger={["click"]}>
                    <Button type="text" icon={<MoreOutlined />} />
                </Dropdown>
            ),
        },
    ];

    // 获取类型名称
    const getTypeName = (type) => {
        const types = {
            openai: "OpenAI",
            sakura: "Sakura",
            google: "Google",
        };
        return types[type] || "自定义";
    };

    // 获取类型颜色
    const getTypeColor = (type) => {
        const colors = {
            openai: "purple",
            sakura: "pink",
            google: "blue",
        };
        return colors[type] || "gray";
    };
    const resetConfig = () => {
        setApis(resetApis);
        messageApi.success("配置已重置为默认值");
        setEditingApi(null);
    };
    return (
        <Layout style={{ userSelect: "none" }}>
            {contextHolder}

            <Content style={{ padding: "24px", userSelect: "none" }}>
                <Card
                    title="当前接口列表"
                    extra={
                        <Space>
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                onClick={() => {
                                    setEditingApi(null);
                                    form.resetFields();
                                    setOkDisabled(true);
                                    setIsModalVisible(true);
                                }}
                            >
                                新增接口
                            </Button>
                            <Button onClick={onClickImport}>导入配置</Button>
                            <Button onClick={saveConfig}>保存配置</Button>
                            <Button onClick={exportConfig}>导出配置</Button>
                            <Button onClick={resetConfig}>重置配置</Button>
                        </Space>
                    }
                >
                    <Table
                        style={{ userSelect: "text" }}
                        columns={columns}
                        dataSource={apis}
                        rowKey="id"
                        pagination={false}
                    />
                </Card>

                {/* 隐藏文件输入用于导入 */}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                />

                {/* 添加/编辑API的模态框 */}
                <Modal
                    title={editingApi ? "编辑接口" : "新增接口"}
                    open={isModalVisible}
                    onOk={handleSubmit}
                    okButtonProps={{ disabled: okDisabled }}
                    onCancel={() => {
                        setIsModalVisible(false);
                        form.resetFields();
                        setOkDisabled(true);
                    }}
                    width={600}
                >
                    <Form
                        form={form}
                        layout="vertical"
                        onValuesChange={checkFormValid}
                    >
                        <Form.Item
                            name="name"
                            label="接口名称"
                            rules={[
                                {
                                    required: true,
                                    message: "请输入接口名称",
                                },
                            ]}
                        >
                            <Input placeholder="例如: OpenAI官方接口" />
                        </Form.Item>

                        <Form.Item
                            name="type"
                            label="接口类型"
                            initialValue="openai"
                            rules={[
                                {
                                    required: true,
                                    message: "请选择接口类型",
                                },
                            ]}
                        >
                            <Select
                                options={[
                                    { value: "openai", label: "OpenAI" },
                                    // { value: "sakura", label: "Sakura" },
                                    // { value: "google", label: "Google" },
                                    // { value: "custom", label: "自定义" },
                                ]}
                            />
                        </Form.Item>

                        <Form.Item
                            name="baseUrl"
                            label="接口地址"
                            rules={[
                                {
                                    required: true,
                                    message: "请输入接口地址",
                                },
                            ]}
                        >
                            <Input placeholder="例如: https://api.openai.com/v1" />
                        </Form.Item>
                        <Form.Item
                            name="modelname"
                            label="模型名称"
                            rules={[
                                { required: false, message: "请输入模型名称" },
                            ]}
                        >
                            <Input.Password placeholder="输入模型名称" />
                        </Form.Item>
                        <Form.Item
                            name="apiKey"
                            label="API密钥"
                            rules={[
                                { required: false, message: "请输入API密钥" },
                            ]}
                        >
                            <Input.Password placeholder="输入API密钥" />
                        </Form.Item>
                    </Form>
                </Modal>
                {/* 粘贴导入的模态框 */}
                <Modal
                    title="粘贴 JSON 导入配置"
                    open={importModalVisible}
                    onOk={handleImportFromText}
                    onCancel={() => {
                        setImportModalVisible(false);
                        setImportText("");
                    }}
                    width={600}
                >
                    <Input.TextArea
                        rows={10}
                        placeholder='例如: [{"id":"1","name":"OpenAI","baseUrl":"..."}]'
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                    />
                </Modal>
            </Content>
        </Layout>
    );
};

export default InterfaceManager;
