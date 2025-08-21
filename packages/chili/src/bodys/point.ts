// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import {
    GeometryNode,
    I18nKeys,
    IShapeMeshData,
    Property,
    Serializer,
    VertexMeshData,
    VisualConfig,
    XYZ,
    XYZLike,
} from "chili-core";

@Serializer.register(["document", "point"])
export class PointNode extends GeometryNode {
    @Property.define("point.position")
    get point(): XYZ {
        return this._point;
    }
    set point(value: XYZLike) {
        this._point = new XYZ(value.x, value.y, value.z);
        this._mesh = undefined;
    }

    private _point: XYZ = new XYZ(0, 0, 0);

    constructor(document: any, point: XYZLike) {
        super(document, "Point", undefined, undefined);
        this.point = point;
    }

    override display(): I18nKeys {
        return "body.point";
    }

    protected override createMesh(): IShapeMeshData {
        const vertexData = VertexMeshData.from(
            this.point,
            VisualConfig.editVertexSize,
            VisualConfig.editVertexColor,
        );
        return vertexData as unknown as IShapeMeshData;
    }
}
