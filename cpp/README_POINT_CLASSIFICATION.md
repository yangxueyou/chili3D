# 点分类功能使用说明

## 概述

点分类功能用于判断一个点是否位于3D几何体的内部、外部或表面。该功能基于OpenCascade的`BRepClass3d_SolidClassifier`类实现。

## API说明

### ShapeFactory.classifyPoint(shape, point)

**参数：**

- `shape`: TopoDS_Shape - 要检查的3D几何体
- `point`: Vector3 - 要分类的点坐标

**返回值：**

- `PointClassificationResult` 对象，包含以下属性：
    - `state`: int - 分类状态
        - `0`: 点在几何体外部 (OUT)
        - `1`: 点在几何体内部 (IN)
        - `2`: 点在几何体表面 (ON)
    - `isOk`: bool - 操作是否成功
    - `error`: string - 错误信息（如果操作失败）

## 使用示例

### JavaScript/TypeScript 示例

```javascript
// 创建一个立方体
let location = { x: 0, y: 0, z: 0 };
let direction = { x: 0, y: 0, z: 1 };
let xDirection = { x: 1, y: 0, z: 0 };
let ax3 = { location, direction, xDirection };
let box = wasm.ShapeFactory.box(ax3, 10, 10, 10).shape;

// 检查点是否在立方体内部
let point = { x: 5, y: 5, z: 5 };
let result = wasm.ShapeFactory.classifyPoint(box, point);

if (result.isOk) {
    switch (result.state) {
        case 0:
            console.log("点在几何体外部");
            break;
        case 1:
            console.log("点在几何体内部");
            break;
        case 2:
            console.log("点在几何体表面");
            break;
    }
} else {
    console.error("分类失败:", result.error);
}
```

### C++ 示例

```cpp
#include <BRepPrimAPI_MakeBox.hxx>
#include <BRepClass3d_SolidClassifier.hxx>
#include <TopAbs_State.hxx>
#include <TopoDS_Shape.hxx>
#include <gp_Pnt.hxx>

void CheckPointInsideShape() {
    // 创建一个立方体（长宽高为 10）
    BRepPrimAPI_MakeBox boxMaker(gp_Pnt(0, 0, 0), 10, 10, 10);
    TopoDS_Shape box = boxMaker.Shape();

    // 创建一个点
    gp_Pnt point(5, 5, 5);  // 在立方体内部的点

    // 使用 BRepClass3d_SolidClassifier 对点进行分类
    BRepClass3d_SolidClassifier classifier(box);
    classifier.Perform(point);

    // 获取分类结果
    TopAbs_State state = classifier.State();

    // 判断点的位置
    if (state == TopAbs_IN) {
        std::cout << "点在几何体内部。" << std::endl;
    } else if (state == TopAbs_ON) {
        std::cout << "点在几何体表面。" << std::endl;
    } else if (state == TopAbs_OUT) {
        std::cout << "点在几何体外部。" << std::endl;
    }
}
```

## 注意事项

1. **几何体类型**：该功能适用于实体形状（如立方体、球体等）。对于面、边或其他类型的拓扑对象，可能需要使用其他方法。

2. **复杂几何体**：对于具有孔洞或复杂结构的几何体，该方法仍然有效，但可能需要更高的计算精度。

3. **精度考虑**：在判断点是否在表面时，OpenCascade使用内部精度设置。如果点非常接近表面，可能会被分类为在表面或内部。

4. **性能**：对于大型或复杂的几何体，点分类操作可能需要较长时间。

## 测试

运行测试文件 `cpp/test/index.html` 可以验证点分类功能是否正常工作。测试包括：

- 点在立方体内部的测试
- 点在立方体外部的测试
- 点在立方体表面的测试
- 点在球体内部和外部的测试

## 相关链接

- [OpenCascade官方文档](https://dev.opencascade.org/)
- [BRepClass3d_SolidClassifier参考](https://dev.opencascade.org/doc/occt-7.5.0/refman/html/class_b_rep_class3d___solid_classifier.html)
