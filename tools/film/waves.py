"""Gravity-capillary bands evaluated in two overlapping material charts."""
import math
import numpy as np


def spectrum(seed):
    # Independent phases and a spread around the onshore wind. Each
    # sinusoidal slope contributes half its squared peak to the variance.
    rng = np.random.default_rng(seed)
    lengths = np.geomspace(.04,.25,18)
    peak = .15*math.sqrt(2/len(lengths))
    for length in lengths:
        angle = rng.normal(.18,.46)
        k = math.tau/length
        yield (k*math.sin(angle),k*math.cos(angle),math.sqrt(9.81*k+.000073*k**3),
               rng.uniform(0,math.tau),peak)


def sky(world,background):
    # Directional environment for glossy rays. Preserve existing diffuse
    # illumination and the shadowed sector on the cliff side.
    nodes,link = world.node_tree.nodes,world.node_tree.links.new
    dot = nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (-.69,.06,.72)
    link(nodes.new("ShaderNodeTexCoord").outputs["Generated"],dot.inputs[0])
    horizon = nodes.new("ShaderNodeMapRange")
    horizon.interpolation_type = "SMOOTHSTEP"
    for name,value in (("From Min",.15),("From Max",.47),("To Min",.19),("To Max",6.4)):
        horizon.inputs[name].default_value = value
    link(dot.outputs["Value"],horizon.inputs[0])
    mix = nodes.new("ShaderNodeMixRGB")
    mix.inputs[1].default_value = (.95,.95,.95,1)
    path = nodes.new("ShaderNodeLightPath")
    reflect = nodes.new("ShaderNodeMath")
    reflect.operation = "MULTIPLY"
    link(path.outputs["Is Glossy Ray"],reflect.inputs[0])
    link(path.outputs["Is Reflection Ray"],reflect.inputs[1])
    link(reflect.outputs[0],mix.inputs[0])
    link(horizon.outputs[0],mix.inputs[2])
    link(mix.outputs[0],background.inputs[1])


def sea(material, scale, interface, glint, fresnel, boundary, mix, absorb, surface, seed):
    nodes = material.node_tree.nodes
    link = material.node_tree.links.new

    def attr(name):
        node = nodes.new("ShaderNodeAttribute")
        node.attribute_name = name
        return node.outputs

    def op(operation, x, y):
        node = nodes.new("ShaderNodeMath")
        node.operation = operation
        for port,value in zip(node.inputs,(x,y)):
            if isinstance(value,float):
                port.default_value = value
            else:
                link(value,port)
        return node.outputs[0]

    # Internal reflections use the unperturbed dielectric, including TIR.
    glass = nodes.new("ShaderNodeBsdfGlass")
    glass.inputs["IOR"].default_value = 1.33
    glass.inputs["Roughness"].default_value = .072
    sides = nodes.new("ShaderNodeMixShader")
    link(nodes.new("ShaderNodeNewGeometry").outputs["Backfacing"],sides.inputs[0])
    link(boundary.outputs[0],sides.inputs[1])
    link(glass.outputs[0],sides.inputs[2])
    link(sides.outputs[0],mix.inputs[1])

    absorb.inputs["Density"].default_value = 2.95*scale
    scatter = nodes.new("ShaderNodeVolumeScatter")
    scatter.inputs["Color"].default_value = (.31,.83,.88,1)
    scatter.inputs["Density"].default_value = .36*scale
    scatter.inputs["Anisotropy"].default_value = .36
    volume = nodes.new("ShaderNodeAddShader")
    link(absorb.outputs[0],volume.inputs[0])
    link(scatter.outputs[0],volume.inputs[1])
    link(volume.outputs[0],surface.inputs["Volume"])

    def vector(operation,a,b):
        node = nodes.new("ShaderNodeVectorMath")
        node.operation = operation
        link(a,node.inputs[0])
        if isinstance(b,tuple):
            node.inputs[1].default_value = b
        else:
            link(b,node.inputs[3 if operation=="SCALE" else 1])
        return node.outputs["Value" if operation=="DOT_PRODUCT" else "Vector"]

    phase = nodes.new("ShaderNodeValue").outputs[0]
    gain = nodes.new("ShaderNodeValue").outputs[0]
    charts = [attr(name)["Vector"] for name in ("windA","windB")]
    shore = attr("shelter")["Fac"]
    offsets = []
    total = None
    for x,y,omega,initial,peak in spectrum(seed):
        k = math.hypot(x,y)
        offset = nodes.new("ShaderNodeValue").outputs[0]
        offsets.append((offset,omega,initial))
        samples = []
        for chart in charts:
            angle = vector("DOT_PRODUCT",chart,(x*scale,y*scale,0))
            wave = nodes.new("ShaderNodeMath")
            wave.operation = "COSINE"
            link(op("ADD",angle,offset),wave.inputs[0])
            samples.append(wave.outputs[0])
        # Blend signed slopes, never interpolate the underlying coordinates.
        value = op("ADD",samples[1],op("MULTIPLY",phase,op("SUBTRACT",*samples)))
        coastal = .36+1.04*(k/157)**.8
        value = op("MULTIPLY",value,op("ADD",1.,op("MULTIPLY",shore,coastal-1)))
        term = nodes.new("ShaderNodeVectorMath")
        term.operation = "SCALE"
        term.inputs[0].default_value = (-peak*x/k,-peak*y/k,0)
        link(value,term.inputs[3])
        total = term.outputs[0] if total is None else vector("ADD",total,term.outputs[0])
    normal = nodes.new("ShaderNodeNewGeometry").outputs["Normal"]
    tangent = vector("SUBTRACT",total,vector("SCALE",normal,vector("DOT_PRODUCT",total,normal)))
    damping = op("MULTIPLY",gain,attr("wind")["Fac"])
    for strength,targets in ((1.,(glint,fresnel)),(.68,(interface,))):
        slope = vector("SCALE",tangent,op("MULTIPLY",strength,damping))
        unit = nodes.new("ShaderNodeVectorMath")
        unit.operation = "NORMALIZE"
        link(vector("ADD",normal,slope),unit.inputs[0])
        for target in targets:
            link(unit.outputs[0],target.inputs["Normal"])

    def update(liquid, index, period, fields, coverage, gap):
        w = math.sin(math.pi*(index%period)/period)**2
        phase.default_value = w
        gain.default_value = 1/math.sqrt(1-1.42*w*(1-w)) if index>=period/2 else 1
        for socket,omega,initial in offsets:
            socket.default_value = initial-omega*index/24
        attrs = liquid.data.attributes
        for start,name in ((3,"windA"),(6,"windB")):
            attrs.new(name,"FLOAT_VECTOR","POINT").data.foreach_set("vector",fields[:,start:start+3].copy().ravel())
        for name,values in (("wind",1-.91*np.clip(fields[:,0]*coverage*.3,0,1)),
                            ("shelter",np.clip(1-gap*scale/.35,0,1))):
            attrs.new(name,"FLOAT","POINT").data.foreach_set("value",values.astype(np.float32))
    return update
