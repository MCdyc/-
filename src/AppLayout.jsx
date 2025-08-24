import React, { useState } from "react";
import { Layout, Menu, theme, message, Button } from "antd";
import {
    TableOutlined,
    SettingOutlined,
    ApiOutlined,
    EditOutlined,
} from "@ant-design/icons";
// import EditableTable from './EditableTable/EditableTable'; // 导入您现有的表格组件
import TableLayout from "./EditableTable/TableLayout";

import InterfaceManager from "./Config/ApiConfig";
import TaskSettings from "./Config/TaskConfig";
import PromptSettings from "./Config/PromptConfig";
const { Header, Sider, Content } = Layout;
// AppLayout 组件：应用的主布局
const AppLayout = () => {
    // 控制侧边栏收起/展开状态
    const [collapsed, setCollapsed] = useState(false);
    // 控制当前选中的菜单项（'table' 或 'settings'）
    const [selectedMenu, setSelectedMenu] = useState("table");

    // 从 Ant Design 主题中获取颜色和圆角等 token
    const {
        token: { colorBgContainer, borderRadiusLG },
    } = theme.useToken();

    // 渲染主内容区域，根据菜单选择切换内容
    const [messageApi, contextHolder] = message.useMessage();
    const info = (text) => {
        messageApi.info(text);
    };

    const renderContent = () => {
        switch (selectedMenu) {
            case "table":
                // 显示翻译列表表格
                return <TableLayout />;
            case "settings":
                // 显示系统设置页面
                return (
                    <div
                        style={{
                            padding: 24,
                            background: colorBgContainer,
                            borderRadius: borderRadiusLG,
                        }}
                    >
                        <h2>系统设置</h2>
                        <p>这里是设置页面，您可以配置应用的各种选项。</p>
                        {/* 可在此处添加设置表单或其他内容 */}
                    </div>
                );
            case "apisettings":
                return <InterfaceManager />; // 显示 API 设置页面
            case "tasksettings":
                return <TaskSettings />; // 显示任务设置页面
            case "promptsettings":
                return <PromptSettings />; // 显示提示词设置页面
            default:
                // 默认显示翻译列表
                return <TableLayout />;
        }
    };

    return (
        // 外层 Layout，设置页面最小高度为 100vh
        <Layout style={{ minHeight: "100vh" }}>
            {contextHolder}
            {/* 侧边栏 Sider */}
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={(value) => setCollapsed(value)}
                theme="light"
                width={200}
            >
                {/* 顶部 Logo 区域，收起时显示图标，展开时显示标题 */}
                <div
                    style={{
                        height: 64,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderBottom: "1px solid rgba(0,0,0,0.1)",
                    }}
                >
                    {!collapsed && <h2 style={{ margin: 0 }}>文本翻译</h2>}
                    {collapsed && <TableOutlined style={{ fontSize: 20 }} />}
                </div>

                {/* 菜单区域，切换不同页面 */}

                <Menu
                    theme="light"
                    selectedKeys={[selectedMenu]}
                    mode="inline"
                    inlineCollapsed={collapsed}
                    style={{ textAlign: "left" }}
                    onSelect={({ key }) => setSelectedMenu(key)}
                    items={[
                        {
                            key: "table",
                            label: "翻译列表 ",
                            icon: <TableOutlined />,
                        },
                        {
                            key: "settings",
                            label: "系统设置",
                            icon: <SettingOutlined />,
                            style: { paddingLeft: 0 },
                            children: [
                                {
                                    key: "apisettings",
                                    label: "接口设置",
                                    icon: <ApiOutlined />,
                                    style: { paddingLeft: 24 },
                                },
                                {
                                    key: "tasksettings",
                                    label: "任务设置",
                                    icon: <SettingOutlined />,
                                    style: { paddingLeft: 24 },
                                },
                                {
                                    key: "promptsettings",
                                    label: "提示词设置",
                                    icon: <EditOutlined />,
                                    style: { paddingLeft: 24 },
                                },
                            ], // 可在此处添加子菜单项
                        },
                    ]}
                />
            </Sider>

            {/* 右侧主区域 Layout */}
            <Layout>
                {/* 内容 Content 区域，显示主内容 */}
                <Content style={{ margin: "24px 16px 0", userSelect: "none" }}>
                    <div
                        style={{
                            padding: 24,
                            minHeight: 360,
                            background: colorBgContainer,
                            borderRadius: borderRadiusLG,
                            overflow: "auto",
                            height: "calc(100vh - 32px)", // 减去顶部 Header 高度
                        }}
                    >
                        {renderContent()}
                    </div>
                </Content>

                {/* 页脚 Footer，显示版权信息 */}
            </Layout>
        </Layout>
    );
};

export default AppLayout;
