import React, { useState, useRef, useEffect } from "react";
import {
    Layout,
    Menu,
    theme,
    Button,
    Space,
    Popconfirm,
    Input,
    message,
    Upload,
} from "antd";
import {
    TableOutlined,
    PlusOutlined,
    DeleteOutlined,
    EditOutlined,
    ExportOutlined,
    TranslationOutlined,
    ImportOutlined,
} from "@ant-design/icons";
import EditableTable from "./EditableTable";
import useTableManager from "./useTableManager";
// import JSZip from "jszip";
// import { saveAs } from "file-saver";

const { Sider, Content } = Layout;

export default function TableLayout() {
    const {
        tables,
        activeTable,
        activeTableId,
        setActiveTableId,
        setTables,
        addTable,
        removeTable,
        updateTableData,
        updateTableName,
    } = useTableManager([]);

    const [editingTableId, setEditingTableId] = useState(null);
    const [editingName, setEditingName] = useState("");
    const [isTranslating, setIsTranslating] = useState(false);
    const inputRef = useRef(null);

    const {
        token: { colorBgContainer },
    } = theme.useToken();

    useEffect(() => {
        if (editingTableId && inputRef.current) {
            inputRef.current.focus();
        }
    }, [editingTableId]);

    const handleDoubleClick = (tableId, tableName, e) => {
        e.stopPropagation();
        setEditingTableId(tableId);
        setEditingName(tableName);
    };

    const saveEdit = () => {
        if (editingTableId && editingName.trim()) {
            updateTableName(editingTableId, editingName.trim());
        }
        setEditingTableId(null);
        setEditingName("");
    };

    const cancelEdit = () => {
        setEditingTableId(null);
        setEditingName("");
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            saveEdit();
        } else if (e.key === "Escape") {
            cancelEdit();
        }
    };
    const [messageApi, contextHolder] = message.useMessage();
    // 导出所有表格为ZIP
    const exportAllToZip = async () => {
        // TODO: 实现导出所有表格为ZIP文件的逻辑
        if (tables.length === 0) {
            messageApi.warning("没有表格可导出");
            return;
        }

        try {
            // 构建要发送的负载：每个文件的 filename 和 dataSource
            const payload = tables.map((t) => ({
                filename: t.name || `table_${t.id}`,
                dataSource: t.dataSource || [],
            }));

            const res = await fetch("http://localhost:5000/api/export_all", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ files: payload }),
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                throw new Error(`导出失败: ${res.status} ${text}`);
            }

            const result = await res.json().catch(() => null);
            const downloadUrl =
                result?.downloadUrl || result?.download_url || result?.url;
            if (downloadUrl) {
                // 尝试直接触发下载 / 打开下载链接
                const a = document.createElement("a");
                a.href = downloadUrl;
                a.target = "_blank";
                a.rel = "noopener";
                document.body.appendChild(a);
                a.click();
                a.remove();
                messageApi.success("导出成功，正在下载");
            } else {
                messageApi.success(
                    (result && result.message) || "导出请求已发送到后端"
                );
            }
        } catch (error) {
            console.error("导出失败:", error);
            messageApi.error(error.message || "导出失败");
        }
    };

    // 批量翻译所有表格
    const handleBatchTranslate = async () => {
        if (tables.length === 0) {
            messageApi.warning("没有可翻译的表格");
            return;
        }

        setIsTranslating(true);
        try {
            // 模拟API请求
            const payload = tables.map((t) => ({
                id: t.id,
                dataSource: t.dataSource || [],
            }));
            const response = await fetch(
                "http://localhost:5000/api/translate_all",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                }
            );

            if (!response.ok) {
                const text = await response.text().catch(() => "");
                throw new Error(`导出失败: ${response.status} ${text}`);
            }
            const resultJson = await response.json().catch(() => null);
            console.log("翻译响应:", resultJson);
            // 兼容后端返回 { data: [...] } 或直接返回数组
            const data = Array.isArray(resultJson)
                ? resultJson
                : resultJson?.data ?? null;
            if (Array.isArray(data)) {
                data.forEach((translatedTable) => {
                    if (translatedTable?.id) {
                        updateTableData(
                            translatedTable.id,
                            translatedTable.dataSource ??
                                translatedTable.data ??
                                []
                        );
                    }
                });
                messageApi.success(`成功翻译 ${data.length} 个表格`);
            } else {
                messageApi.warning("后端返回的翻译结果格式不符合预期");
            }
        } catch (error) {
            console.error("翻译失败:", error);
            messageApi.error("翻译失败");
        } finally {
            setIsTranslating(false);
        }
    };

    // 模拟翻译API

    // const handleFileUpload = async (file) => {
    //     try {
    //         const formData = new FormData();
    //         formData.append("file", file);

    //         const response = await fetch("http://localhost:5000/api/upload", {
    //             method: "POST",
    //             body: formData,
    //         });
    //         if (!response.ok) {
    //             throw new Error("文件上传失败");
    //         }
    //         const result = await response.json();
    //         const previewData = result;
    //         setImportData(previewData);
    //         setImportModalVisible(true);
    //     } catch (error) {
    //         messageApi.error(error.message);
    //     }
    //     return false; // 阻止默认上传行为
    // };
    // 处理文件导入
    // const newTable = {
    //     id: `table_${Date.now()}`,
    //     name: `表格 ${tables.length + 1}`,
    //     dataSource: [],
    //     columns: [
    //         {
    //             title: "原文",
    //             dataIndex: "source_text",
    //             key: "source_text",
    //             width: 400,
    //         },
    //         {
    //             title: "译文",
    //             dataIndex: "translated_text",
    //             key: "translated_text",
    //         },
    //     ],
    // };
    const handleImport = async (file) => {
        return new Promise(async (resolve, reject) => {
            try {
                const formData = new FormData();
                formData.append("file", file);
                const filename = file.name; // 去掉文件扩展名
                const res = await fetch("http://localhost:5000/api/upload", {
                    method: "POST",
                    body: formData,
                });

                if (!res.ok) {
                    throw new Error(`上传失败: ${res.status}`);
                }

                const result = await res.json();
                // 后端推荐返回 { filename, data } 结构

                // 如果后端没返回 data，则在前端解析文本内容（兼容旧流程）

                // 添加新表格，并使用后端返回的 filename 作为表名
                const tmpdata = {
                    id: `table_${Date.now()}`,
                    name: filename,
                    dataSource: result,
                    columns: [
                        {
                            title: "原文",
                            dataIndex: "source_text",
                            key: "source_text",
                            width: 400,
                        },
                        {
                            title: "译文",
                            dataIndex: "translated_text",
                            key: "translated_text",
                        },
                    ],
                };
                setTables((prev) => [...prev, tmpdata]);
                console.log("导入成功:", filename, result);
                messageApi.success(`成功导入 ${filename}`);
                resolve(false); // 阻止 antd Upload 的默认上传
            } catch (error) {
                console.error("导入失败:", error);
                messageApi.error(`导入 ${file.name} 失败`);
                reject(error);
            }
        });
    };

    return (
        <Layout
            style={{
                minHeight: "calc(80vh - 64px)",
                maxHeight: "calc(100vh - 80px)",
            }}
        >
            {contextHolder}
            <Sider
                width={200}
                style={{
                    background: colorBgContainer,
                    display: "flex",
                    flexDirection: "column",
                    height: "calc(100vh - 80px)", // 减去顶部 Header 高度
                    position: "relative", // 父容器相对定位，便于底部
                    // position: "relative", // 父容器相对定位，便于底部吸附
                }}
            >
                <div
                    style={{
                        padding: 12,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <Space>
                        <TableOutlined />
                        <span>打开的表格</span>
                    </Space>
                    <Button
                        type="primary"
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={addTable}
                    />
                </div>
                <div style={{ flex: 1, overflow: "auto" }}>
                    <Menu
                        mode="inline"
                        selectedKeys={activeTableId ? [activeTableId] : []}
                        onClick={({ key }) => {
                            if (!editingTableId) {
                                setActiveTableId(key);
                            }
                        }}
                        items={tables.map((t) => ({
                            key: t.id,
                            label: (
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        userSelect: "none",
                                    }}
                                    onDoubleClick={(e) =>
                                        handleDoubleClick(t.id, t.name, e)
                                    }
                                >
                                    {editingTableId === t.id ? (
                                        <Input
                                            ref={inputRef}
                                            value={editingName}
                                            onChange={(e) =>
                                                setEditingName(e.target.value)
                                            }
                                            onBlur={saveEdit}
                                            onKeyDown={handleKeyDown}
                                            size="small"
                                            style={{ flex: 1, marginRight: 8 }}
                                            placeholder="输入表名"
                                        />
                                    ) : (
                                        <span
                                            style={{
                                                flex: 1,
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                                textAlign: "left",
                                            }}
                                        >
                                            {t.name}
                                        </span>
                                    )}

                                    <div>
                                        {editingTableId === t.id ? (
                                            <EditOutlined
                                                style={{
                                                    color: "#1890ff",
                                                    marginRight: 8,
                                                }}
                                                onClick={saveEdit}
                                            />
                                        ) : (
                                            <Popconfirm
                                                title="确认删除该表？"
                                                onConfirm={(e) => {
                                                    e?.stopPropagation?.();
                                                    removeTable(t.id);
                                                }}
                                                onCancel={(e) =>
                                                    e?.stopPropagation?.()
                                                }
                                                okText="删除"
                                                cancelText="取消"
                                            >
                                                <DeleteOutlined
                                                    style={{
                                                        color: "rgba(0,0,0,0.25)",
                                                    }}
                                                    onClick={(e) =>
                                                        e.stopPropagation()
                                                    }
                                                />
                                            </Popconfirm>
                                        )}
                                    </div>
                                </div>
                            ),
                        }))}
                        style={{
                            flex: 1,
                            minHeight: 0,
                            overflow: "auto",
                            maxHeight: "calc(100vh - 256px)", // 根据顶部/底部控件高度调整
                        }}
                    />
                </div>
                {/* 底部操作按钮 */}
                <div
                    style={{
                        padding: 12,
                        borderTop: "1px solid #f0f0f0",
                        flexShrink: 0,
                        position: "absolute", // 固定在侧栏可见区域底部
                        bottom: 0,
                        background: colorBgContainer,
                        zIndex: 2,
                    }}
                >
                    <Space direction="vertical" style={{ width: "100%" }}>
                        <Upload
                            multiple
                            accept=".csv,.txt,.xlsx"
                            showUploadList={false}
                            beforeUpload={handleImport}
                            // customRequest={({ file }) => handleImport(file)}
                        >
                            <Button icon={<ImportOutlined />} block>
                                批量导入
                            </Button>
                        </Upload>
                        <Button
                            icon={<ExportOutlined />}
                            block
                            onClick={exportAllToZip}
                        >
                            导出全部为ZIP
                        </Button>
                        <Button
                            type="primary"
                            icon={<TranslationOutlined />}
                            block
                            loading={isTranslating}
                            onClick={handleBatchTranslate}
                        >
                            批量翻译
                        </Button>
                    </Space>
                </div>
            </Sider>

            <Layout>
                <Content
                    style={{
                        margin: 16,
                        display: "flex",
                        flexDirection: "column",
                        minHeight: 0, // 允许子元素正确收缩/滚动
                        maxHeight: "calc(100vh - 96px)", // 减去顶部 Header 高度
                    }}
                >
                    {activeTable ? (
                        <div
                            style={{
                                background: colorBgContainer,
                                padding: 16,
                                display: "flex",
                                flexDirection: "column",
                                flex: 1, // 占满 Content 可用高度，保证背景充满
                                minHeight: 0, // 在 flex 容器中避免子元素撑开父容器
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    marginBottom: 12,
                                }}
                            >
                                <h3 style={{ margin: 0 }}>
                                    {activeTable.name}
                                </h3>
                                <Space>
                                    <Button
                                        onClick={() => setActiveTableId(null)}
                                    >
                                        关闭
                                    </Button>
                                </Space>
                            </div>

                            {/* 表格外层做为可滚动区域，保证背景扩展 */}
                            <div
                                style={{
                                    flex: 1,
                                    minHeight: 0,
                                    overflow: "auto",
                                }}
                            >
                                <EditableTable
                                    dataSource={activeTable.dataSource || []}
                                    setDataSource={(newData) =>
                                        updateTableData(activeTable.id, newData)
                                    }
                                    defaultColumns={activeTable.columns}
                                    tableName={activeTable.name}
                                />
                            </div>
                        </div>
                    ) : (
                        <div
                            style={{
                                padding: 24,
                                background: colorBgContainer,
                            }}
                        >
                            未选中任何表格
                        </div>
                    )}
                </Content>
            </Layout>
        </Layout>
    );
}
