import { useState } from "react";
import { message } from "antd";

/**
 * 表格导入导出Hook
 * @param {Array} dataSource 表格数据源
 * @param {Function} setDataSource 更新数据源的方法
 * @returns {Object} 导入导出相关方法和状态
 */
export const useImportExport = (dataSource, setDataSource, columns) => {
    const [importModalVisible, setImportModalVisible] = useState(false);
    const [importData, setImportData] = useState([]);

    /**
     * 处理文件上传
     * @param {File} file
     * @returns {boolean} 是否阻止默认上传行为
     */
    const handleFileUpload = async (file) => {
        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch("http://localhost:5000/api/upload", {
                method: "POST",
                body: formData,
            });
            if (!response.ok) {
                throw new Error("文件上传失败");
            }
            const result = await response.json();
            const previewData = result;
            setImportData(previewData);
            setImportModalVisible(true);
        } catch (error) {
            console.error("文件上传错误:", error);
        }
        return false; // 阻止默认上传行为
    };

    /**
     * 确认导入数据
     */
    const confirmImport = () => {
        const formattedData = importData;
        const unmatchedColumns = columns.filter(
            (col) =>
                !importData.some((item) => item[col.dataIndex] !== undefined)
        );

        if (unmatchedColumns.length > 0) {
            console.warn(
                `${unmatchedColumns.length}个字段未匹配: ${unmatchedColumns
                    .map((c) => c.title)
                    .join(", ")}`
            );
        }

        setDataSource(formattedData);
        console.info(`成功导入 ${formattedData.length} 条数据`);
        setImportModalVisible(false);
    };

    return {
        importModalVisible,
        setImportModalVisible,
        importData,
        handleFileUpload,
        confirmImport,
    };
};
