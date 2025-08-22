// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import { EdgeNode } from "chili";
import { IDocument, INode } from "chili-core";
import { TreeItem } from "./treeItem";
import style from "./treeModel.module.css";

export class TreeModel extends TreeItem {
    // 静态变量来追踪当前高亮的边ID和文档
    private static currentEdgeHighlightId: number | undefined;
    private static currentHighlightDocument: IDocument | undefined;

    constructor(document: IDocument, node: INode) {
        super(document, node);
        this.append(this.name, this.visibleIcon);
        this.classList.add(style.panel);
    }

    getSelectedHandler(): HTMLElement {
        return this;
    }

    override addSelectedStyle(style: string) {
        super.addSelectedStyle(style);
        if (this.node instanceof EdgeNode) {
            this.highlightEdge();
        }
    }

    override removeSelectedStyle(style: string) {
        super.removeSelectedStyle(style);
        if (this.node instanceof EdgeNode) {
            this.unhighlightEdge();
        }
    }

    private highlightEdge() {
        const edgeNode = this.node as EdgeNode;
        const document = (this as any).document as IDocument;

        // 先清除之前的边高亮
        this.clearPreviousEdgeHighlight();

        // 使用边的网格数据来创建高亮显示
        try {
            // 创建包含单个边的Wire
            const wireResult = document.application.shapeFactory.wire([edgeNode.edge]);
            if (wireResult.isOk && wireResult.value) {
                const edgeMeshData = wireResult.value.edgesMeshPosition();

                // 修改颜色为红色
                const highlightData = {
                    ...edgeMeshData,
                    color: 0xff0000, // 红色
                };

                const highlightId = document.visual.highlighter.highlightMesh(highlightData);

                // 保存当前高亮信息到静态变量
                TreeModel.currentEdgeHighlightId = highlightId;
                TreeModel.currentHighlightDocument = document;

                document.visual.update();
            }
        } catch (error) {
            console.warn("无法高亮边:", error);
        }
    }

    private unhighlightEdge() {
        this.clearPreviousEdgeHighlight();
    }

    private clearPreviousEdgeHighlight() {
        // 清除之前的边高亮
        if (TreeModel.currentEdgeHighlightId !== undefined && TreeModel.currentHighlightDocument) {
            TreeModel.currentHighlightDocument.visual.highlighter.removeHighlightMesh(
                TreeModel.currentEdgeHighlightId,
            );
            TreeModel.currentEdgeHighlightId = undefined;
            TreeModel.currentHighlightDocument.visual.update();
            TreeModel.currentHighlightDocument = undefined;
        }
    }
}

customElements.define("tree-model", TreeModel);
