import React from "react";
import { message } from "antd";
import "antd/dist/reset.css";
import { DeleteOutlined, EditOutlined, CopyOutlined } from "@ant-design/icons";

export default function createTableActions({
    dataSource,
    setDataSource,
    selectedCell,
    setSelectedCell,
    setEditingCell,
    setContextMenuVisible,
    messageApi,
}) {
    const handleContextMenu = (record, dataIndex, e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSelectedCell({ key: record.key, dataIndex, record });
    };

    const handleDoubleClick = (record, dataIndex) => {
        setEditingCell({ key: record.key, dataIndex });
    };

    const handleSave = (record) => {
        setEditingCell({ key: "", dataIndex: "" });
    };

    const deleteRecord = (key) => {
        setDataSource((prev) => prev.filter((item) => item.key !== key));
    };

    const copyText = (text) => {
        navigator.clipboard?.writeText(text).then(
            () => messageApi.success("已复制到剪贴板"),
            () => messageApi.error("复制失败，请手动复制")
        );
    };
    const addRecord = () => {
        const newKey = `${Date.now()}`;
        const newRow = { key: newKey, name: "", age: "", address: "" };
        setDataSource((prev) => [...prev, newRow]);
        messageApi.info("新增行成功");
    };

    const menuItems = [
        {
            key: "edit",
            icon: <EditOutlined />,
            label: "编辑行",
            onClick: () => {
                if (selectedCell) {
                    setEditingCell({
                        key: selectedCell.key,
                        dataIndex: selectedCell.dataIndex,
                    });
                    setContextMenuVisible(false);
                }
                setSelectedCell(null);
            },
        },
        {
            key: "copy",
            icon: <CopyOutlined />,
            label: "复制内容",
            onClick: () => {
                const record = selectedCell?.record;
                if (record) copyText(record[selectedCell.dataIndex]);
                setSelectedCell(null);
                setContextMenuVisible(false);
            },
        },
        {
            key: "delete",
            icon: <DeleteOutlined />,
            label: "删除行",
            onClick: () => {
                if (selectedCell) deleteRecord(selectedCell.key);
                setSelectedCell(null);
                setContextMenuVisible(false);
            },
        },
    ];

    return {
        handleContextMenu,
        handleDoubleClick,
        handleSave,
        deleteRecord,
        addRecord,
        copyText,
        menuItems,
    };
}
