// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import {
    command,
    I18n,
    IEdge,
    IFace,
    IShape,
    PubSub,
    ShapeType,
    Transaction,
    VisualState,
    XYZ,
} from "chili-core";
import { EdgeNode, PointNode } from "../../bodys";
import { SelectShapeStep } from "../../step/selectStep";
import { MultistepCommand } from "../multistepCommand";
// 用户点击界面上的 ribbon 按钮
// 按钮的 onclick 事件会调用 PubSub.default.pub("executeCommand", "modify.featurePoint")
@command({
    key: "modify.featurePoint",
    icon: "icon-circle",
})
export class FeaturePointCommand extends MultistepCommand {
    protected override async executeMainTask() {
        Transaction.execute(this.document, I18n.translate("command.modify.featurePoint"), async () => {
            const shapes = this.stepDatas[0].shapes.map((x) => x.shape);

            if (shapes.length !== 2) {
                throw new Error("需要选择两个模型");
            }

            // 使用布尔运算找到相交区域
            const intersectionShape = this.findIntersectionShape(shapes[0], shapes[1]);

            if (!intersectionShape) {
                throw new Error("选中的两个模型之间没有相交");
            }

            // 在相交形状上创建特征点
            await this.createFeaturePointsOnShape(intersectionShape);

            this.document.visual.update();
        });
    }

    private findIntersectionShape(shape1: IShape, shape2: IShape): IShape | null {
        try {
            // 使用布尔运算的"交集"操作找到相交部分
            const result = this.application.shapeFactory.booleanCommon([shape1], [shape2]);

            if (result.isOk && result.value) {
                return result.value;
            }

            return null;
        } catch (error) {
            console.error("布尔运算失败:", error);
            return null;
        }
    }

    private async createFeaturePointsOnShape(intersectionShape: IShape) {
        // 获取原始的两个形状
        const shapes = this.stepDatas[0].shapes.map((x) => x.shape);
        const shape1 = shapes[0];
        const shape2 = shapes[1];

        // 获取相交形状的所有边
        const edges = this.getAllEdges(intersectionShape);
        console.log(edges, "---------------edges");

        if (edges.length === 0) {
            // 如果没有边，说明没有相交边界，弹窗提示
            PubSub.default.pub("displayError", "选中的两个模型之间没有相交边界，无法创建特征点。");
            return;
        } else {
            // 简化边界检测：直接在边上创建特征点
            // 过滤掉过短的边（可能是内部边）
            const validEdges = edges.filter((edge) => {
                try {
                    const curve = edge.curve;
                    const startParam = curve.firstParameter();
                    const endParam = curve.lastParameter();
                    const length = endParam - startParam;
                    return length > 0.001; // 只保留足够长的边
                } catch (error) {
                    return false;
                }
            });

            // 只对足够长的边创建边节点并添加到文档中
            let edgeNodeIndex = 1;
            for (const [index, edge] of validEdges.entries()) {
                // 检查边的长度
                try {
                    const curve = edge.curve;
                    const startParam = curve.firstParameter();
                    const endParam = curve.lastParameter();
                    const length = endParam - startParam;

                    // 只对足够长的边创建EdgeNode（显示在项目和属性面板中）
                    if (length > 0.05) {
                        // 使用更严格的长度阈值，过滤掉更多短边
                        const edgeNode = new EdgeNode(this.document, edge, `相交边_${edgeNodeIndex}`);
                        this.document.addNode(edgeNode);

                        // 在边上创建特征点
                        await this.createFeaturePointsOnEdgeOptimized(
                            edge,
                            `注视特征点_${edgeNodeIndex}`,
                            edgeNode,
                        );
                        edgeNodeIndex++;
                    } else {
                        // 对于太短的边，只创建特征点但不创建EdgeNode（不显示在项目和属性面板中）
                        await this.createFeaturePointsOnEdgeOptimized(
                            edge,
                            `短边特征点_${index + 1}`,
                            undefined,
                            true,
                        );
                    }
                } catch (error) {
                    console.warn("处理边时出错:", error);
                }
            }
        }
    }

    private getAllEdges(shape: IShape): IEdge[] {
        const edges: IEdge[] = [];

        if (shape.shapeType === ShapeType.Edge) {
            edges.push(shape as IEdge);
        } else if (shape.shapeType === ShapeType.Face) {
            const faceEdges = (shape as IFace).findSubShapes(ShapeType.Edge) as IEdge[];
            edges.push(...faceEdges);
        } else {
            // 对于复合形状，递归查找所有边
            const subShapes = shape.findSubShapes(ShapeType.Edge) as IEdge[];
            edges.push(...subShapes);
        }

        return edges;
    }

    private getAllFaces(shape: IShape): IFace[] {
        const faces: IFace[] = [];

        if (shape.shapeType === ShapeType.Face) {
            faces.push(shape as IFace);
        } else {
            // 对于复合形状，递归查找所有面
            const subShapes = shape.findSubShapes(ShapeType.Face) as IFace[];
            faces.push(...subShapes);
        }

        return faces;
    }

    private async createFeaturePointsOnEdgeOptimized(
        edge: IEdge,
        baseName: string,
        edgeNode?: EdgeNode,
        hidePoints: boolean = false,
    ) {
        const curve = edge.curve;
        const startParam = curve.firstParameter();
        const endParam = curve.lastParameter();

        // 使用边节点的特征点数量，如果没有边节点则使用默认值4
        const featurePointCount = edgeNode?.featurePointCount || 4;

        // 创建特征点
        const keyPoints = [];
        for (let i = 0; i < featurePointCount; i++) {
            const param = startParam + (endParam - startParam) * (i / (featurePointCount - 1));
            const name = i === 0 ? "起点" : i === featurePointCount - 1 ? "终点" : `${i + 1}点`;
            keyPoints.push({ param, name });
        }

        // 获取原始的两个形状
        const shapes = this.stepDatas[0].shapes.map((x) => x.shape);
        const shape1 = shapes[0];
        const shape2 = shapes[1];

        for (const [index, keyPoint] of keyPoints.entries()) {
            const point = curve.value(keyPoint.param);

            // 检查点是否在真正的相交边界上
            const isValid = await this.isValidIntersectionPoint(point, shape1, shape2);
            if (isValid) {
                // 创建点节点
                const pointNode = new PointNode(this.document, point);
                pointNode.name = `${baseName}_${keyPoint.name}`;

                // 如果是短边的特征点，设置为不可见（不显示在项目和属性面板中）
                if (hidePoints) {
                    pointNode.visible = false;
                }

                this.document.addNode(pointNode);
            }
        }
    }

    private async isValidIntersectionPoint(point: XYZ, shape1: IShape, shape2: IShape): Promise<boolean> {
        try {
            // 使用 wasm.ShapeFactory.classifyPoint 检查点是否在两个形状的表面或边界上
            const result1 = this.application.shapeFactory.classifyPoint(shape1, point);
            const result2 = this.application.shapeFactory.classifyPoint(shape2, point);

            if (result1.isOk && result2.isOk) {
                // state: 0=OUT, 1=IN, 2=ON
                // 只有当点同时在两个形状的表面或边界上时，才认为是有效的相交点
                const isOnShape1 = result1.value.state === 2; // ON
                const isOnShape2 = result2.value.state === 2; // ON
                return isOnShape1 && isOnShape2;
            }

            // 如果检测失败，默认创建特征点
            return true;
        } catch (error) {
            console.error("相交点验证失败:", error);
            // 如果检测失败，默认创建特征点
            return true;
        }
    }

    protected override getSteps() {
        return [
            new SelectShapeStep(ShapeType.Shape, "prompt.select.shapes", {
                multiple: true, // 允许选择多个形状
                shapeFilter: {
                    // 允许选择各种形状类型
                    allow: (shape) => {
                        return (
                            shape.shapeType === ShapeType.Solid ||
                            shape.shapeType === ShapeType.Compound ||
                            shape.shapeType === ShapeType.CompoundSolid ||
                            shape.shapeType === ShapeType.Face ||
                            shape.shapeType === ShapeType.Edge
                        );
                    },
                },
                selectedState: VisualState.faceTransparent,
            }),
        ];
    }
}
