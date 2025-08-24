import React from "react";
import { Resizable } from "react-resizable";
import "react-resizable/css/styles.css";
import "./Resizable.css"; // 新增导入

const ResizableTitle = (props) => {
    const { onResize, width, className = "", ...restProps } = props;

    if (!width) {
        return <th className={className} {...restProps} />;
    }

    return (
        <Resizable
            width={width}
            height={0}
            onResize={onResize}
            // 启用 userSelectHack，避免拖动时选中文字导致跟随异常
            draggableOpts={{ enableUserSelectHack: false }}
            // 提供显式的把手，便于定位与样式控制
            handle={<span className="resizable-handle" />}
        >
            {/* th 需相对定位以便把手使用绝对定位 */}
            <th className={`${className} resizable-th`} {...restProps} />
        </Resizable>
    );
};

export default ResizableTitle;
