// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import { EdgeNode, PointNode } from "chili";
import { div, input, NumberConverter, span } from "chili-controls";
import { Binding, IDocument, Localize, Property, PubSub, Transaction } from "chili-core";
import commonStyle from "./common.module.css";
import style from "./input.module.css";
import { PropertyBase } from "./propertyBase";

export class EdgeFeaturePointProperty extends PropertyBase {
    readonly converter = new NumberConverter();

    constructor(
        readonly document: IDocument,
        objects: any[],
        readonly property: Property,
    ) {
        super(objects);
        this.append(
            div(
                { className: commonStyle.panel },
                span({ className: commonStyle.propertyName, textContent: new Localize(property.display) }),
                input({
                    className: style.box,
                    type: "number",
                    min: "2",
                    max: "20",
                    value: new Binding(objects[0], property.name, this.converter),
                    onchange: this.handleChange,
                    onkeydown: this.handleKeyDown,
                }),
            ),
        );
    }

    private readonly handleChange = (e: Event) => {
        this.setValue(e.target as HTMLInputElement);
    };

    private readonly handleKeyDown = (e: KeyboardEvent) => {
        e.stopPropagation();
        if (e.key === "Enter") {
            this.setValue(e.target as HTMLInputElement);
        }
    };

    private readonly setValue = (input: HTMLInputElement) => {
        const newValue = this.converter.convertBack(input.value);
        if (!newValue.isOk) {
            PubSub.default.pub("showToast", "error.default:{0}", newValue.error);
            return;
        }

        // 验证数值范围
        if (newValue.value < 2 || newValue.value > 20) {
            PubSub.default.pub("showToast", "toast.info", "特征点数量必须在2-20之间");
            return;
        }

        Transaction.execute(this.document, "修改特征点数量", () => {
            this.objects.forEach((obj) => {
                if (obj instanceof EdgeNode) {
                    const oldValue = obj.featurePointCount;
                    obj.featurePointCount = newValue.value;

                    // 只有当数量真正改变时才重新生成特征点
                    if (oldValue !== newValue.value) {
                        this.regenerateFeaturePoints(obj);
                    }
                }
            });
            this.document.visual.update();
        });
    };

    private regenerateFeaturePoints(edgeNode: EdgeNode) {
        // 删除现有的特征点
        const existingPoints: PointNode[] = [];
        let node = this.document.rootNode.firstChild;
        while (node) {
            if (node instanceof PointNode && node.name.includes(edgeNode.name)) {
                existingPoints.push(node);
            }
            node = node.nextSibling;
        }
        existingPoints.forEach((point) => point.parent?.remove(point));

        // 重新生成特征点
        this.createFeaturePointsOnEdge(edgeNode);
    }

    private createFeaturePointsOnEdge(edgeNode: EdgeNode) {
        const edge = edgeNode.edge;
        const curve = edge.curve;
        const startParam = curve.firstParameter();
        const endParam = curve.lastParameter();
        const featurePointCount = edgeNode.featurePointCount;

        // 创建特征点
        for (let i = 0; i < featurePointCount; i++) {
            const param = startParam + (endParam - startParam) * (i / (featurePointCount - 1));
            const point = curve.value(param);
            const name = i === 0 ? "起点" : i === featurePointCount - 1 ? "终点" : `${i + 1}点`;

            // 创建点节点
            const pointNode = new PointNode(this.document, point);
            pointNode.name = `${edgeNode.name}_${name}`;
            this.document.addNode(pointNode);
        }
    }
}

customElements.define("edge-feature-point-property", EdgeFeaturePointProperty);
