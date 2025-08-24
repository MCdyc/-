import React, { useState, useRef, useEffect } from "react";
import { Table, Input, Button, Upload, Modal, Dropdown, message } from "antd";
import {
    UploadOutlined,
    DownloadOutlined,
    DownOutlined,
} from "@ant-design/icons";
import { useImportExport } from "./useImportExport";
import useCellStatus from "./CellStatus.js";
import createTableActions from "./Function.js";
import ResizableTitle from "./ResizableTitle.js";
import { exportToFile } from "./FileUtils.js";
// 可编辑单元格渲染器
const EditableTable = ({
    dataSource,
    setDataSource,
    defaultColumns = [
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
    tableName = "表格数据",
}) => {
    // 从 props 接收 dataSource 和 setDataSource
    const [columns, setColumns] = useState(defaultColumns);
    // 表格数据源状态
    const [messageApi, contextHolder] = message.useMessage();
    // 自动设置 columns 的函数
    const getDefaultColumns = () => [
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
    ];

    const {
        setEditingCell,
        selectedCell,
        setSelectedCell,
        contextMenuVisible,
        setContextMenuVisible,
        contextMenuPosition,
        setContextMenuPosition,
        isCellSelected,
        isCellEditing,
    } = useCellStatus(setDataSource, messageApi);

    const {
        handleContextMenu,
        handleDoubleClick,
        handleSave,
        addRecord,
        menuItems,
    } = createTableActions({
        dataSource,
        setDataSource,
        selectedCell,
        setSelectedCell,
        setEditingCell,
        setContextMenuVisible,
        messageApi,
    });

    const handleResize =
        (index) =>
        (e, { size }) => {
            const newColumns = [...columns];
            newColumns[index] = {
                ...newColumns[index],
                width: size.width,
            };
            setColumns(newColumns);
        };

    const highlightedCellStyle = {
        background: "#f0f7ff",
        cursor: "pointer",
    };

    const makeOnCell = (dataIndex) => (record) => ({
        //双击事件
        onDoubleClick: () => handleDoubleClick(record, dataIndex),
        // 右键菜单事件
        onContextMenu: (e) => {
            setSelectedCell({ key: record.key, dataIndex });
            // 阻止默认右键菜单
            e.preventDefault();
            handleContextMenu(record, dataIndex, e);
        },
        // 点击事件
        onClick: (e) => {
            // 阻止事件冒泡，避免触发右键菜单
            e.stopPropagation();
            setSelectedCell({ key: record.key, dataIndex });
        },
        style: {
            background: isCellSelected(record, dataIndex)
                ? highlightedCellStyle.background
                : "inherit",
            cursor: "pointer",
        },
    });

    // const colCounter = useRef(0);
    const dropdownRef = useRef(null);

    //编辑单元格
    const makeEditableRenderer = (dataIndex) => (text, record) => {
        if (isCellEditing(record, dataIndex)) {
            return (
                <Input
                    autoFocus
                    defaultValue={text}
                    style={{ width: "100%", boxSizing: "border-box" }}
                    onBlur={() => handleSave(record)}
                    onPressEnter={() => handleSave(record)}
                    onChange={(e) => {
                        const value = e.target.value;
                        setDataSource((prev) => {
                            const newData = [...prev];
                            const idx = newData.findIndex(
                                (item) => item.key === record.key
                            );
                            if (idx !== -1) {
                                newData[idx] = {
                                    ...newData[idx],
                                    [dataIndex]: value,
                                };
                            }
                            return newData;
                        });
                    }}
                />
            );
        }
        return <div className="cell-content">{text}</div>;
    };

    const mergedColumns = columns.map((col, index) => ({
        ...col,
        onCell: makeOnCell(col.dataIndex),
        render: makeEditableRenderer(col.dataIndex),
        onHeaderCell: (column) => ({
            width: column.width,
            onResize: handleResize(index),
        }),
    }));

    const {
        importModalVisible,
        setImportModalVisible,
        importData,
        handleFileUpload,
        confirmImport,
    } = useImportExport(dataSource, setDataSource, columns);
    // 处理右键菜单点击事件
    const handleContextMenuClick = (e) => {
        e.preventDefault();
        setContextMenuPosition({ x: e.clientX, y: e.clientY });
        setContextMenuVisible(true);
    };

    useEffect(() => {
        const handleClick = () => setContextMenuVisible(false);
        document.addEventListener("click", handleClick);
        return () => document.removeEventListener("click", handleClick);
    }, [setContextMenuVisible]);

    return (
        <div style={{ padding: 20 }}>
            {contextHolder}
            {/* 顶部操作按钮 */}
            <div
                style={{
                    marginBottom: 16,
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                }}
            >
                {/* 隐藏文件输入：用于导入 txt/csv/xlsx */}
                {/* <input
                    type="file"
                    accept=".txt,.csv,.xlsx"
                    style={{ display: "none" }}
                    onChange={(e) => {
                        const file = e.target.files && e.target.files[0];
                        if (file) {
                            handleFileUpload(file);
                            e.target.value = "";
                        }
                    }}
                /> */}

                {/* 导入下拉 */}
                <Upload
                    accept=".csv,.txt,.xlsx"
                    beforeUpload={handleFileUpload}
                    showUploadList={false}
                >
                    <Button icon={<UploadOutlined />}>导入</Button>
                </Upload>

                {/* 导出下拉（CSV/JSON） */}
                <Dropdown
                    menu={{
                        items: [
                            { key: "export-csv", label: "导出为 CSV" },
                            { key: "export-json", label: "导出为 JSON" },
                            { key: "export-txt", label: "导出为 TXT" },
                            { key: "export-xlsx", label: "导出为 XLSX" },
                        ],
                        onClick: ({ key }) => {
                            switch (key) {
                                case "export-csv":
                                    exportToFile(
                                        dataSource,
                                        tableName,
                                        "csv",
                                        messageApi
                                    );
                                    break;
                                case "export-json":
                                    exportToFile(
                                        dataSource,
                                        tableName,
                                        "json",
                                        messageApi
                                    );
                                    break;
                                case "export-txt":
                                    exportToFile(
                                        dataSource,
                                        tableName,
                                        "txt",
                                        messageApi
                                    );
                                    break;
                                case "export-xlsx":
                                    exportToFile(
                                        dataSource,
                                        tableName,
                                        "xlsx",
                                        messageApi
                                    );
                                    break;
                            }
                        },
                    }}
                    trigger={["click"]}
                >
                    <Button icon={<DownloadOutlined />}>
                        导出 <DownOutlined />
                    </Button>
                </Dropdown>

                {/* 新增行保持为单独按钮 */}
                <Button onClick={addRecord}>新增行</Button>
            </div>
            {/* 导入预览模态框 */}
            <Modal
                title="导入预览"
                open={importModalVisible}
                onOk={confirmImport}
                onCancel={() => setImportModalVisible(false)}
                width={600}
            >
                <Table
                    columns={columns}
                    dataSource={importData}
                    pagination={false}
                    scroll={{ y: 300 }}
                    size="small"
                    bordered
                />
            </Modal>
            <div onContextMenu={handleContextMenuClick}>
                {/* 主表格 */}
                <Table
                    bordered
                    components={{
                        header: {
                            cell: ResizableTitle,
                        },
                    }}
                    dataSource={dataSource}
                    columns={mergedColumns}
                    pagination={false}
                    style={{
                        width: "100%",
                        tableLayout: "fixed",
                        userSelect: "none",
                    }}
                />
                <Dropdown
                    menu={{
                        items: menuItems,
                    }}
                    trigger={["contextMenu"]}
                    open={contextMenuVisible}
                    onOpenChange={(open) => setContextMenuVisible(open)}
                >
                    <div
                        ref={dropdownRef}
                        style={{
                            position: "absolute",
                            top: contextMenuPosition.y,
                            left: contextMenuPosition.x,
                            width: 1,
                            height: 1,
                            visibility: "hidden",
                        }}
                    />
                </Dropdown>
            </div>
        </div>
    );
};

export default EditableTable;

//增加列功能，暂时不用
// const addColumn = () => {
//     const title = window.prompt('请输入列标题（例如：邮箱）');
//     if (!title) return;

//     const dataIndex = window.prompt('请输入字段名（可选，默认自动生成）') || `col_${Date.now()}`;

//     setColumns(prev => {
//         const newColumns = [...prev];
//         let lastColumnWidth;
//         if (newColumns.length > 0) {
//             const lastIdx = newColumns.length - 1;
//             const lastCol = { ...newColumns[lastIdx] };
//             lastCol.width = lastCol.width || 160; // 若无宽度则赋默认值
//             newColumns[lastIdx] = lastCol;
//         }

//         newColumns.push({
//             title,
//             dataIndex,
//             key: dataIndex,
//             onCell: makeOnCell(dataIndex),
//             render: makeEditableRenderer(dataIndex),
//             onHeaderCell: (column) => ({
//                 width: column.width,
//                 onResize: handleResize(newColumns.length - 1),
//             }),
//         });

//         return newColumns;
//     });

//     setDataSource(prev => prev.map(item => ({
//         ...item,
//         [dataIndex]: item[dataIndex] || '',
//     })));
// };
