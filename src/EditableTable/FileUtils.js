import Papa from "papaparse";

// 导出为指定格式文件
// async 为sync 函数，接收 dataSource 和 fileName 参数
export const exportToFile = async (
    dataSource,
    fileName,
    format,
    messageApi
) => {
    if (!dataSource || dataSource.length === 0) {
        messageApi.warning("没有数据可导出");
        return;
    }

    // 准备导出的数据（排除React的key字段）

    const filename = fileName;
    console.log("fileName:", filename); // 调试输出文件名
    try {
        const resp = await fetch("http://localhost:5000/api/export", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                filename: filename,
                dataSource: JSON.stringify(dataSource),
                format: format,
            }),
            // console.log("fileName:", filename), // Moved out of fetch options
        });

        if (!resp.ok) {
            const text = await resp.text();
            throw new Error(text || `状态码 ${resp.status}`);
        }

        const json = await resp.json();
        if (json.downloadUrl) {
            // 打开下载链接，浏览器会触发文件下载
            window.open(json.downloadUrl, "_blank");
        } else {
            messageApi.error("后端未返回下载链接");
        }
    } catch (err) {
        messageApi.error(err.message || "导出失败");
    }
};

/**
 * 解析CSV文件
 * @param {File} file CSV文件
 * @returns {Promise<Array>} 解析后的数据
 */
