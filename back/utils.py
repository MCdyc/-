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


def file_processer(file_path):
    list1 = []
    if file_path.endswith(".csv"):
        df = pd.read_csv(file_path)
        cols = list(df.columns)
        # 安全获取第一、第二列索引或名称
        has_col1 = len(cols) >= 1
        has_col2 = len(cols) >= 2

        for _, row in df.iterrows():  # iterrows 返回 (index, Series)
            # 优先按列名取值，若列不存在则按位置取，若仍无则用空字符串
            source_text = ""
            translated_text = ""
            if has_col1:
                try:
                    source_text = row[cols[0]]
                except Exception:
                    source_text = row.iloc[0] if len(row) > 0 else ""
            else:
                source_text = ""

            if has_col2:
                try:
                    translated_text = row[cols[1]]
                except Exception:
                    translated_text = row.iloc[1] if len(row) > 1 else ""
            else:
                translated_text = ""

            # 处理 NaN -> 空字符串
            if pd.isna(source_text):
                source_text = ""
            if pd.isna(translated_text):
                translated_text = ""

            list1.append(
                {
                    "key": str(uuid.uuid4()),
                    "source_text": str(source_text),
                    "translated_text": str(translated_text),
                }
            )
    elif file_path.endswith(".xlsx"):
        df = pd.read_excel(file_path)
        cols = list(df.columns)
        has_col1 = len(cols) >= 1
        has_col2 = len(cols) >= 2

        for _, row in df.iterrows():
            source_text = row[cols[0]] if has_col1 else ""
            translated_text = row[cols[1]] if has_col2 else ""
            if pd.isna(source_text):
                source_text = ""
            if pd.isna(translated_text):
                translated_text = ""
            list1.append(
                {
                    "key": str(uuid.uuid4()),
                    "source_text": str(source_text),
                    "translated_text": str(translated_text),
                }
            )
    elif file_path.endswith(".txt"):
        with open(file_path, "r", encoding="utf-8") as f:
            lines = f.readlines()
            for line in lines:
                if not line.strip():
                    continue
                list1.append(
                    {
                        "key": str(uuid.uuid4()),
                        "source_text": line.strip(),
                        "translated_text": "",
                    }
                )
    return list1  # 返回处理后的列表


def filename_processor(raw_filename, suffix):
    """
    处理前端传来的文件名，返回安全的文件名（不含后缀）和导出文件的完整路径
    """
    name = str(raw_filename or "").strip()
    if not name:
        name = "表格数据"
    # 去掉可能的后缀并清理非法字符
    if name.find(".") != -1:
        name, ext = os.path.splitext(name)
    name = re.sub(r"[-\s]+", "_", name)  # 空格和连字符替换为下划线
    name = name.strip("_")
    if not name:
        name = "表格数据"

    ts = time.strftime("%Y%m%d_%H%M%S")
    safe_name = secure_filename(f"{name}_{ts}.{suffix}")
    print(safe_name)
    path = os.path.join(EXPORT_DIR, safe_name)
    return safe_name, path


def data_processor(data):
    # 处理数据，确保每个字典都有 source_text 和 translated_text 键
    processed_data = []
    for item in data:
        if isinstance(item, dict):
            source_text = item.get("source_text", "")
            translated_text = item.get("translated_text", "")
            processed_data.append(
                {
                    "source_text": str(source_text).strip(),  # 去除首尾空白
                    "translated_text": str(translated_text).strip(),
                }
            )
    # 去除 source_text 和 translated_text 的首尾空白
    return processed_data
