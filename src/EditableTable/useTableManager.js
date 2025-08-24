import { useState, useEffect } from "react";

export default function useTableManager(initialTables = []) {
    // 从 localStorage 初始化
    const [tables, setTables] = useState(() => {
        try {
            const saved = localStorage.getItem("tables");
            return saved ? JSON.parse(saved) : initialTables;
        } catch {
            return initialTables;
        }
    });

    const [activeTableId, setActiveTableId] = useState(() => {
        const saved = localStorage.getItem("activeTableId");
        return saved || (initialTables.length > 0 ? initialTables[0].id : null);
    });

    // 持久化到 localStorage
    useEffect(() => {
        localStorage.setItem("tables", JSON.stringify(tables));
        if (activeTableId) {
            localStorage.setItem("activeTableId", activeTableId);
        }
    }, [tables, activeTableId]);

    // 获取当前活动表格
    const activeTable = tables.find((table) => table.id === activeTableId);

    // 添加新表格
    const newTable = {
        id: `table_${Date.now()}`,
        name: `表格 ${tables.length + 1}`,
        dataSource: [],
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
    const addTable = () => {
        setTables((prev) => [...prev, newTable]);
        setActiveTableId(newTable.id);
    };

    // 删除表格
    const removeTable = (id) => {
        setTables((prev) => prev.filter((table) => table.id !== id));

        // 如果删除的是当前活动表格，激活第一个表格
        if (id === activeTableId) {
            setActiveTableId(tables[0]?.id);
        }
    };

    // 更新表格数据
    const updateTableData = (id, newDataOrUpdater) => {
        setTables((prevTables) =>
            prevTables.map((table) => {
                if (table.id !== id) return table;
                const current = table.dataSource;
                const resolved =
                    typeof newDataOrUpdater === "function"
                        ? newDataOrUpdater(current)
                        : newDataOrUpdater;
                return {
                    ...table,
                    dataSource: Array.isArray(resolved) ? resolved : [],
                };
            })
        );
    };
    // 重命名表格
    const updateTableName = (id, newName) => {
        setTables(
            tables.map((table) =>
                table.id === id ? { ...table, name: newName } : table
            )
        );
    };
    return {
        tables,
        activeTable,
        activeTableId,
        setActiveTableId,
        setTables,
        addTable,
        removeTable,
        updateTableData,
        updateTableName, // 导出这个方法
    };
}
