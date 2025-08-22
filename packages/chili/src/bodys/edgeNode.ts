// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import { I18nKeys, IDocument, IEdge, Property, Serializer, VisualNode } from "chili-core";
import { Id } from "chili-core/src/foundation";
import { PointNode } from "./point";

@Serializer.register(["document", "edge", "name", "id"])
export class EdgeNode extends VisualNode {
    private _edge: IEdge;
    private _featurePointCount: number = 4;

    constructor(document: IDocument, edge: IEdge, name: string, id: string = Id.generate()) {
        super(document, name, id);
        this._edge = edge;
    }

    @Serializer.serialze()
    get edge(): IEdge {
        return this._edge;
    }

    @Serializer.serialze()
    @Property.define("edge.featurePointCount")
    get featurePointCount(): number {
        return this._featurePointCount;
    }
    set featurePointCount(value: number) {
        const oldValue = this._featurePointCount;
        this.setProperty("featurePointCount", value);

        // 当特征点数量改变时，触发特征点重新生成
        if (oldValue !== value) {
            this.regenerateFeaturePoints();
        }
    }

    override display(): I18nKeys {
        return "body.edgeNode";
    }

    override boundingBox(): any {
        // 边的边界框计算
        try {
            const curve = this._edge.curve;
            const startParam = curve.firstParameter();
            const endParam = curve.lastParameter();
            const startPoint = curve.value(startParam);
            const endPoint = curve.value(endParam);

            return {
                min: {
                    x: Math.min(startPoint.x, endPoint.x),
                    y: Math.min(startPoint.y, endPoint.y),
                    z: Math.min(startPoint.z, endPoint.z),
                },
                max: {
                    x: Math.max(startPoint.x, endPoint.x),
                    y: Math.max(startPoint.y, endPoint.y),
                    z: Math.max(startPoint.z, endPoint.z),
                },
            };
        } catch (error) {
            return undefined;
        }
    }

    private regenerateFeaturePoints() {
        // 删除现有的特征点
        const existingPoints: any[] = [];
        let node = this.document.rootNode.firstChild;
        while (node) {
            if (node.name && node.name.includes(this.name) && node.name.includes("注视特征点")) {
                existingPoints.push(node);
            }
            node = node.nextSibling;
        }
        existingPoints.forEach((point) => point.parent?.remove(point));

        // 重新生成特征点
        this.createFeaturePointsOnEdge();
    }

    private createFeaturePointsOnEdge() {
        const edge = this._edge;
        const curve = edge.curve;
        const startParam = curve.firstParameter();
        const endParam = curve.lastParameter();
        const featurePointCount = this._featurePointCount;

        // 创建特征点
        for (let i = 0; i < featurePointCount; i++) {
            const param = startParam + (endParam - startParam) * (i / (featurePointCount - 1));
            const point = curve.value(param);
            const name = i === 0 ? "起点" : i === featurePointCount - 1 ? "终点" : `${i + 1}点`;

            // 创建点节点
            const pointNode = new PointNode(this.document, point);
            pointNode.name = `${this.name}_${name}`;
            this.document.addNode(pointNode);
        }
    }

    protected override onVisibleChanged(): void {
        // 边的可见性处理
        super.onVisibleChanged();
    }

    protected override onParentVisibleChanged(): void {
        // 父节点可见性处理
        super.onParentVisibleChanged();
    }
}
