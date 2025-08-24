# 导入 Flask 框架及相关模块
from flask import (
    Flask,
    request,
    jsonify,
)  # Flask: Web 框架, request: 请求对象, jsonify: 返回 JSON
from flask_cors import CORS  # CORS: 解决跨域问题
import uuid  # uuid: 生成唯一标识符
import os
import pandas as pd  # pandas: 数据处理库
import json
import re
import time
import csv
from werkzeug.utils import secure_filename  # secure_filename: 安全处理文件名
from flask import send_from_directory

EXPORT_DIR = "exports"  # 定义导出文件的目录
if not os.path.exists(EXPORT_DIR):  # 如果目录不存在
    os.makedirs(EXPORT_DIR)  # 创建目录

UPLOAD_DIR = "uploads"  # 定义上传文件的目录
if not os.path.exists(UPLOAD_DIR):  # 如果目录不存在
    os.makedirs(UPLOAD_DIR)  # 创建目录
# 创建 Flask 应用实例
app = Flask(__name__)
CORS(app)  # 允许所有来源跨域访问，开发阶段使用，生产环境建议限制 origin

from utils import file_processer, data_processor, filename_processor


# 文件上传接口，处理 multipart/form-data
@app.route("/api/upload", methods=["POST"])
def upload_file():
    f = request.files.get("file")  # 获取上传的文件对象
    # print(f)  # 输出文件对象到后端终端日志
    filename = f.filename
    filename = secure_filename(filename)  # 确保文件名安全
    path = os.path.join(UPLOAD_DIR, filename)  # 拼接文件保存路径
    f.save(path)  # 保存文件到指定路径

    if not f:  # 如果没有文件
        return jsonify({"error": "no file"}), 400  # 返回错误及 400 状态码
    # 这里只读取文件名和大小做示例，实际生产环境需保存文件并做校验
    return jsonify(file_processer(path))  # 调用处理函数并转为 JSON 返回


def save_file(data, path, fmt):
    df = pd.DataFrame(data)  # 将数据转换为 DataFrame
    if fmt == "csv":
        # 清理并写 CSV（带 BOM）
        if not df.empty:
            df.dropna(
                subset=["source_text", "translated_text"], how="all", inplace=True
            )
            df = df.loc[~((df["source_text"] == "") & (df["translated_text"] == ""))]
            df = df.fillna("")
        with open(path, "w", encoding="utf-8-sig", newline="") as f:
            if not df.empty:
                df.to_csv(f, index=False, quoting=csv.QUOTE_NONNUMERIC)
            else:
                f.write("")
    elif fmt == "xlsx":
        # 写 Excel，需要 openpyxl 等支持库
        if not df.empty:
            df = df.fillna("")
        # pandas to_excel 会根据扩展名创建文件
        df.to_excel(path, index=False, engine="openpyxl")
    elif fmt == "json":
        # 写 JSON 文件（保持中文）
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
    elif fmt == "txt":
        with open(path, "w", encoding="utf-8") as f:
            for v in data:
                f.write(v["source_text"])
                f.write("\n")
                f.write(v["translated_text"])
                f.write("\n")


@app.route("/api/export", methods=["POST"])
def export():
    payload = request.get_json(silent=True) or {}
    # 兼容前端可能使用 filename 或 fileName
    safe_filename, path = filename_processor(payload.get("filename"), "csv")
    # 读取并解析 data 字段：支持前端传字符串或数组
    raw_data = payload.get("dataSource", "[]")
    print("Raw data:", raw_data)  # 输出原始数据到后端终端日志
    try:
        rows = json.loads(raw_data) if isinstance(raw_data, str) else raw_data
    except Exception:
        rows = []
    fmt = (payload.get("format") or payload.get("type") or "csv").lower()

    # 处理数据并写 CSV
    processed = data_processor(rows)
    try:
        os.makedirs(EXPORT_DIR, exist_ok=True)
        save_file(processed, path, fmt)  # 保存文件
        download_url = (
            request.host_url.rstrip("/") + f"/exports/{os.path.basename(path)}"
        )
        return jsonify({"downloadUrl": download_url})
    except Exception as e:
        return jsonify({"error": "export failed", "detail": str(e)}), 500


@app.route("/api/get_data", methods=["POST"])
def get_data():
    """
    示例 POST 接口，返回一些静态数据
    """
    data = request.get_json() or {}
    print(type(data))  # 输出数据类型到后端终端日志
    print("Received data:", data)
    return jsonify(data)


Config_Dir = "config"  # 定义配置文件目录
if not os.path.exists(Config_Dir):  # 如果目录不存在
    os.makedirs(Config_Dir)  # 创建目录


@app.route("/api/get_taskconfig", methods=["GET"])
def get_taskconfig():
    config_path = os.path.join(Config_Dir, "task_config.json")
    default_config = {
        "maxTokens": 512,
        "concurrentTasks": 10,
        "requestTimeout": 60,
        "maxRounds": 3,
        "enableLogging": False,
    }

    if not os.path.exists(config_path):
        return jsonify(default_config)

    try:
        with open(config_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        # 合并默认值和配置文件的值
        merged_config = {**default_config, **data}
        return jsonify(merged_config)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/save_taskconfig", methods=["POST"])
def save_taskconfig():
    """
    示例 POST 接口，返回一些静态数据
    """
    data = request.get_json() or {}
    with open(os.path.join(Config_Dir, "task_config.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return jsonify({"status": "success", "message": "配置已保存"})


@app.route("/api/get_apisconfig", methods=["GET"])
def get_apisconfig():
    config_path = os.path.join(Config_Dir, "apis_config.json")
    default_config = [
        {
            "id": "1",
            "name": "OpenAI官方",
            "baseUrl": "https://api.openai.com/v1",
            "apiKey": "sk-*****",
            "active": "true",
            "type": "openai",
        },
        {
            "id": "2",
            "name": "本地Sakura",
            "baseUrl": "http://localhost:8080/api",
            "apiKey": "",
            "active": "false",
            "type": "sakura",
        },
        {
            "id": "3",
            "name": "Google Gemini",
            "baseUrl": "https://generativelanguage.googleapis.com/v1beta",
            "apiKey": "AIza*****",
            "active": "false",
            "type": "google",
        },
    ]

    if not os.path.exists(config_path):
        return jsonify(default_config)

    try:
        with open(config_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        # 合并默认值和配置文件的值
        print(type(data))  # 输出数据类型到后端终端日志
        print("Loaded API config:", data)

        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/save_apis_config", methods=["POST"])
def save_apiconfig():
    """
    示例 POST 接口，返回一些静态数据
    """
    data = request.get_json() or {}
    with open(os.path.join(Config_Dir, "apis_config.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return jsonify({"status": "success", "message": "配置已保存"})


@app.route("/api/get_prompt_settings", methods=["GET"])
def get_prompt_settings():
    config_path = os.path.join(Config_Dir, "prompt_config.json")
    prompt_settings = {}
    with open(config_path, "r", encoding="utf-8") as f:
        try:
            prompt_settings = json.load(f)
        except Exception:
            prompt_settings = {}
    return jsonify(prompt_settings.get("settings", {}))


@app.route("/api/save_prompt_settings", methods=["POST"])
def save_prompt_settings():
    config_path = os.path.join(Config_Dir, "prompt_config.json")
    prompt_settings = {}
    try:
        data = request.get_json()
        prompt_settings["settings"] = data
        with open(config_path, "w", encoding="utf-8") as f:
            json.dump(prompt_settings, f, ensure_ascii=False, indent=2)
        return jsonify({"status": "success"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


ZIP_EXPORT_DIR = "zip_exports"  # 定义导出 ZIP 文件的目录


import shutil


def zip_folder_shutil(src_dir, out_zip_path_without_ext):
    # out_zip_path_without_ext: 不含 .zip 后缀的目标路径（例如 "zip_exports/myzip"）
    os.makedirs(os.path.dirname(out_zip_path_without_ext), exist_ok=True)
    # 返回生成的文件路径，例如 "zip_exports/myzip.zip"
    return shutil.make_archive(out_zip_path_without_ext, "zip", root_dir=src_dir)


from rich import print
from collections import defaultdict  # 用于计数文件名重复情况


@app.route("/api/export_all", methods=["POST"])
def export_zip():
    if not os.path.exists(ZIP_EXPORT_DIR):  # 如果目录不存在
        os.makedirs(ZIP_EXPORT_DIR)  # 创建目录
    payload = request.get_json(silent=True) or {}
    # print(payload)  # 输出接收到的 JSON 数据到后端终端日志
    mp = defaultdict(int)
    payload = payload.get("files")
    for v in payload:
        print("[[green]INFO[/]]", v)  # 输出每个数据项到后端终端日志
        filename = v.get("filename", "")
        filename = str(filename).strip()
        raw_data = v.get("dataSource", "[]")

        if filename.find(".") != -1:
            filename, ext = os.path.splitext(filename)
            if ext.lower() not in [".csv", ".xlsx", ".json", ".txt"]:
                ext = ".csv"
        else:
            ext = ".csv"

        mp[f"{filename}{ext}"] += 1
        data = data_processor(raw_data)
        if mp[f"{filename}{ext}"] > 1:
            filename = f"{filename}_{mp[filename]}"
        path = os.path.join(ZIP_EXPORT_DIR, f"{filename}{ext}")
        print("[[blue]SAVING[/]]", path)
        save_file(data, path, ext[1:])  # 保存文件
    print(mp)  # 输出文件名计数到后端终端日志
    export_path = os.path.join(EXPORT_DIR, "exported_files.zip")
    zip_folder_shutil(ZIP_EXPORT_DIR, export_path[:-4])  # 压缩导出目录为 ZIP 文件
    for filename in os.listdir(ZIP_EXPORT_DIR):
        file_path = os.path.join(ZIP_EXPORT_DIR, filename)
        os.remove(file_path)
    return jsonify(
        {
            "downloadUrl": request.host_url.rstrip("/")
            + f"/exports/{os.path.basename(export_path)}"
        }
    )
    # 压缩导出目录为 ZIP 文件


# from fileprocesser import translate_text
from fileprocesser import TranslationProcessor


@app.route("/api/translate_all", methods=["POST"])
def translate_all():
    translation_processor = TranslationProcessor()
    payload = request.get_json(silent=True) or {}
    # print(payload)  # 输出接收到的 JSON 数据到后端终端日志
    result = translation_processor.translate_text(payload)
    return jsonify({"status": "success", "data": result})


#     # 压缩导出目录为 ZIP 文件


@app.route("/exports/<filename>", methods=["GET"])
def download_file(filename):
    safe_name = os.path.basename(filename)  # 防止路径穿越
    path = os.path.join(EXPORT_DIR, safe_name)  # 拼接安全的文件路径

    # print(f"Downloading file: {safe_name}")  # 输出下载文件名到后端终端日志
    # if not os.path.exists(path):
    #     print("File not found:", path)
    #     return jsonify({"error": "File not found"}), 404
    # else:
    #     print("File exists, preparing to send:", path)
    export_dir = os.path.abspath(EXPORT_DIR)  # 获取绝对路径
    try:
        # Flask >=2.0 使用 download_name，低版本使用 attachment_filename
        return send_from_directory(
            export_dir,
            safe_name,
            as_attachment=True,
            mimetype="text/csv; charset=utf-8",
            download_name=safe_name,
        )
    except FileNotFoundError:
        return jsonify({"error": "File not found"}), 404


# 主程序入口，启动 Flask 服务
if __name__ == "__main__":
    app.run(debug=True, port=5000)  # 开启调试模式，监听 5000 端口
