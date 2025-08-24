import { useState, useEffect } from "react";
import { message } from "antd";

export default function useCellStatus(
    setDataSource,
    messageApi,
    initial = { key: "", dataIndex: "" }
) {
    // 单元格状态管理 Hook
    // editingCell: 当前正在编辑的单元格 { key, dataIndex }
    const [editingCell, setEditingCell] = useState(initial);
    // selectedCell: 当前选中的单元格 { key, dataIndex }
    const [selectedCell, setSelectedCell] = useState(null);
    // highlightedCell: 当前高亮的单元格 { key, dataIndex }
    // 右键菜单状态
    const [contextMenuVisible, setContextMenuVisible] = useState(false);
    // 右键菜单位置
    const [contextMenuPosition, setContextMenuPosition] = useState({
        x: 0,
        y: 0,
    });
    const info = (text) => {
        messageApi.info(text);
    };
    const isCellSelected = (record, dataIndex) => {
        return (
            selectedCell?.key === record.key &&
            selectedCell?.dataIndex === dataIndex
        );
    };

    const isCellEditing = (record, dataIndex) => {
        return (
            editingCell?.key === record.key &&
            editingCell?.dataIndex === dataIndex
        );
    };
    // 监听键盘事件，删除选中单元格内容
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.key === "Delete" || e.key === "Backspace") && selectedCell) {
                e.preventDefault();
                setDataSource((prev) => {
                    const newData = [...prev];
                    const index = newData.findIndex(
                        (item) => item.key === selectedCell.key
                    );
                    if (index !== -1) {
                        newData[index] = {
                            ...newData[index],
                            [selectedCell.dataIndex]: "",
                        };
                    }
                    return newData;
                });
                // 可选：保留高亮或取消高亮，这里取消高亮
                setSelectedCell(null);
                info("已清除选中单元格内容");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedCell, setDataSource]);
    // 点击页面其他区域取消选中
    useEffect(() => {
        const handleDocClick = (e) => {
            // 如果点击目标既不在表格内也不在右键菜单内，则取消选中
            if (
                !e.target.closest(".ant-table") &&
                !e.target.closest(".ant-dropdown")
            ) {
                setSelectedCell(null);
            }
        };
        document.addEventListener("click", handleDocClick);
        return () => document.removeEventListener("click", handleDocClick);
    }, []);

    return {
        editingCell,
        setEditingCell,
        selectedCell,
        setSelectedCell,
        contextMenuVisible,
        setContextMenuVisible,
        contextMenuPosition,
        setContextMenuPosition,
        isCellSelected,
        isCellEditing,
    };
}
