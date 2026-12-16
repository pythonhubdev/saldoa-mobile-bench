// The Welcome screen's 3D logo (SPEC2.md, "3D logo"), one native iOS view that every framework embeds.
// Copy this file into an app's iOS sources. It reads logo-half.mesh from the main bundle.
import SceneKit
import UIKit

@objc(SaldoaLogo3DView)
public final class SaldoaLogo3DView: UIView, SCNSceneRendererDelegate {
    private let scnView = SCNView(frame: .zero, options: [SCNView.Option.preferredRenderingAPI.rawValue: SCNRenderingAPI.metal.rawValue])
    private let group = SCNNode(), upper = SCNNode(), lower = SCNNode()
    private let shadow = CAShapeLayer()
    private var start: TimeInterval = -1
    private var announced = false
    /** Called once, on the main thread, after the first frame with the model is rendered. */
    @objc public var onFirstFrame: (() -> Void)?

    public override init(frame: CGRect) {
        super.init(frame: frame)
        // The stage fill (sunken) and the soft floor shadow belong to this view, so it looks the same in every host.
        backgroundColor = UIColor(red: 0xE6 / 255, green: 0xE3 / 255, blue: 0xD9 / 255, alpha: 1)
        shadow.fillColor = UIColor.clear.cgColor
        shadow.shadowColor = UIColor(red: 0x0E / 255, green: 0x0D / 255, blue: 0x0B / 255, alpha: 1).cgColor
        shadow.shadowOpacity = 0.1
        shadow.shadowRadius = 5
        shadow.shadowOffset = .zero
        layer.addSublayer(shadow)
        scnView.backgroundColor = .clear
        scnView.antialiasingMode = .multisampling4X
        scnView.rendersContinuously = true
        scnView.delegate = self
        scnView.isUserInteractionEnabled = false
        scnView.scene = SaldoaLogo3DView.makeScene(group: group, upper: upper, lower: lower)
        scnView.pointOfView = scnView.scene?.rootNode.childNode(withName: "camera", recursively: false)
        scnView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        scnView.frame = bounds
        addSubview(scnView)
    }

    required init?(coder: NSCoder) { fatalError("not used") }

    public override func layoutSubviews() {
        super.layoutSubviews()
        let ellipse = CGRect(x: bounds.midX - 96, y: bounds.maxY - 72 - 16, width: 192, height: 32)
        shadow.frame = bounds
        shadow.shadowPath = UIBezierPath(ovalIn: ellipse).cgPath
    }

    public override func didMoveToWindow() {
        super.didMoveToWindow()
        scnView.isPlaying = window != nil  // renders only while on screen
        if window == nil { start = -1 }
    }

    public func renderer(_ renderer: SCNSceneRenderer, updateAtTime time: TimeInterval) {
        if start < 0 { start = time }
        let p = SaldoaLogo3DView.pose(time - start)
        group.simdPosition = SIMD3(p[0], p[1], 0)
        group.simdEulerAngles = SIMD3(p[4], p[3], 0)
        group.simdScale = SIMD3(repeating: p[2])
        upper.simdPosition = SIMD3(-p[5] * 0.35, p[5] * 0.12, p[5] * 0.3)
        lower.simdPosition = SIMD3(p[5] * 0.35, -p[5] * 0.12, -p[5] * 0.3)
    }

    public func renderer(_ renderer: SCNSceneRenderer, didRenderScene scene: SCNScene, atTime time: TimeInterval) {
        guard !announced else { return }
        announced = true
        DispatchQueue.main.async { [weak self] in self?.onFirstFrame?() }
    }

    static func pose(_ t: Double) -> [Float] {
        let from: [Double] = [0, -0.9, 0.8, -1.0, 0.35, 1.4], to: [Double] = [0, 0.42, 0.9, -0.4, 0.18, 0.3]
        let k = min(1, t / 1.4), e = k < 0.5 ? 4 * k * k * k : 1 - pow(-2 * k + 2, 3) / 2
        var p = (0..<6).map { from[$0] + (to[$0] - from[$0]) * e }
        p[3] += sin(t * 0.62) * 0.09 * e
        p[4] += sin(t * 0.41) * 0.03 * e
        p[1] += sin(t * 0.8) * 0.03 * e
        return p.map(Float.init)
    }

    /** Where logo-half.mesh is, for a host that keeps it outside the main bundle's top level. */
    @objc public static var meshURL: URL? = Bundle.main.url(forResource: "logo-half", withExtension: "mesh")

    private static var geometry: SCNGeometry = {
        let url = meshURL!
        let data = try! Data(contentsOf: url)
        let count = Int(data.withUnsafeBytes { $0.load(as: UInt32.self) })
        let body = data.subdata(in: 4..<data.count)
        let positions = SCNGeometrySource(data: body, semantic: .vertex, vectorCount: count, usesFloatComponents: true,
                                          componentsPerVector: 3, bytesPerComponent: 4, dataOffset: 0, dataStride: 24)
        let normals = SCNGeometrySource(data: body, semantic: .normal, vectorCount: count, usesFloatComponents: true,
                                        componentsPerVector: 3, bytesPerComponent: 4, dataOffset: 12, dataStride: 24)
        let indices = (0..<UInt32(count)).map { $0 }
        let element = SCNGeometryElement(indices: indices, primitiveType: .triangles)
        return SCNGeometry(sources: [positions, normals], elements: [element])
    }()

    private static func material(_ color: UIColor, roughness: CGFloat, clearCoat: CGFloat, clearCoatRoughness: CGFloat) -> SCNMaterial {
        let m = SCNMaterial()
        m.lightingModel = .physicallyBased
        m.diffuse.contents = color
        m.metalness.contents = 0.0
        m.roughness.contents = roughness
        m.clearCoat.contents = clearCoat
        m.clearCoatRoughness.contents = clearCoatRoughness
        m.isDoubleSided = true
        return m
    }

    private static func makeScene(group: SCNNode, upper: SCNNode, lower: SCNNode) -> SCNScene {
        let scene = SCNScene()
        let up = (geometry.copy() as! SCNGeometry), down = (geometry.copy() as! SCNGeometry)
        up.materials = [material(UIColor(red: 0, green: 0x72 / 255, blue: 0x4F / 255, alpha: 1), roughness: 0.28, clearCoat: 1, clearCoatRoughness: 0.12)]
        down.materials = [material(UIColor(red: 0x7F / 255, green: 0xBF / 255, blue: 0xA6 / 255, alpha: 1), roughness: 0.36, clearCoat: 0.7, clearCoatRoughness: 0.22)]
        upper.geometry = up
        let lowerHalf = SCNNode(geometry: down)
        lowerHalf.eulerAngles.z = .pi
        lower.addChildNode(lowerHalf)
        group.addChildNode(upper)
        group.addChildNode(lower)
        scene.rootNode.addChildNode(group)

        let camera = SCNNode()
        camera.name = "camera"
        camera.camera = SCNCamera()
        camera.camera!.fieldOfView = 26
        camera.camera!.zNear = 0.1
        camera.camera!.zFar = 100
        camera.camera!.wantsHDR = true
        camera.camera!.wantsExposureAdaptation = false
        camera.position = SCNVector3(0, 0, 16)
        scene.rootNode.addChildNode(camera)

        // The design's lights. SceneKit has no hemisphere light: an ambient light at the sky and ground's mean stands in.
        let ambient = SCNNode(); ambient.light = SCNLight(); ambient.light!.type = .ambient
        ambient.light!.color = UIColor(red: 0.92, green: 0.91, blue: 0.88, alpha: 1); ambient.light!.intensity = 1200
        scene.rootNode.addChildNode(ambient)
        for (position, color, intensity) in [(SCNVector3(-5, 7, 9), UIColor.white, 2200.0),
                                             (SCNVector3(6, 2, 6), UIColor(red: 1, green: 0.98, blue: 0.94, alpha: 1), 800.0),
                                             (SCNVector3(4, -4, -6), UIColor(red: 0.886, green: 0.957, blue: 0.918, alpha: 1), 1000.0)] {
            let node = SCNNode(); node.light = SCNLight(); node.light!.type = .directional
            node.light!.color = color; node.light!.intensity = CGFloat(intensity)
            node.position = position
            node.look(at: SCNVector3Zero)
            scene.rootNode.addChildNode(node)
        }
        return scene
    }
}
