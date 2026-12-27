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
    # One radiance field for all paths. The cliff cuts off the eastern
    # horizon. A broad pale opening faces the low sun.
    nodes,link = world.node_tree.nodes,world.node_tree.links.new
    direction = nodes.new("ShaderNodeTexCoord").outputs["Generated"]
    dot = nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (-.69,-.38,.616)
    link(direction,dot.inputs[0])
    remap = nodes.new("ShaderNodeMath")
    remap.operation = "MULTIPLY_ADD"
    remap.inputs[1].default_value = .5
    remap.inputs[2].default_value = .5
    link(dot.outputs["Value"],remap.inputs[0])
    gradient = nodes.new("ShaderNodeValToRGB")
    ramp = gradient.color_ramp
    ramp.elements[0].color = (.035,.047,.061,1)
    ramp.elements[1].color = (.83,.87,.91,1)
    ramp.elements.new(.38).color = (.085,.13,.19,1)
    ramp.elements.new(.64).color = (.245,.385,.56,1)
    # Break the horizon with broad, stationary cloud openings. Only
    # the surface normals move the reflected shapes across the water.
    cloud = nodes.new("ShaderNodeTexNoise")
    cloud.inputs["Scale"].default_value = 4.8
    cloud.inputs["Detail"].default_value = 2.
    link(direction,cloud.inputs[0])
    shift = nodes.new("ShaderNodeMath")
    shift.operation = "MULTIPLY_ADD"
    shift.inputs[1].default_value = .54
    shift.inputs[2].default_value = -.27
    link(cloud.outputs["Fac"],shift.inputs[0])
    edge = nodes.new("ShaderNodeMath")
    edge.operation = "ADD"
    link(remap.outputs[0],edge.inputs[0])
    link(shift.outputs[0],edge.inputs[1])
    link(edge.outputs[0],gradient.inputs[0])
    link(gradient.outputs[0],background.inputs[0])


def sea(material, scale, glass, seed):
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
    # The same facet normal governs both Snell and Fresnel, including
    # rays leaving the water at or beyond the critical angle.
    slope = vector("SCALE",tangent,damping)
    unit = nodes.new("ShaderNodeVectorMath")
    unit.operation = "NORMALIZE"
    link(vector("ADD",normal,slope),unit.inputs[0])
    # Linearised capillary rise h = h0 exp(-d / lc). Differentiate
    # per shading point to resolve the roll below the mesh spacing.
    distance = attr("wallDistance")["Fac"]
    exponent = op("MULTIPLY",op("MAXIMUM",distance,0.),-scale/.00272)
    rise = op("POWER",math.e,exponent)
    roll = nodes.new("ShaderNodeBump")
    roll.inputs["Distance"].default_value = .0021/scale
    link(rise,roll.inputs["Height"])
    link(unit.outputs[0],roll.inputs["Normal"])
    link(roll.outputs[0],glass.inputs["Normal"])

    def update(liquid, index, period, fields, coverage, gap):
        w = math.sin(math.pi*(index%period)/period)**2
        phase.default_value = w
        gain.default_value = 1/math.sqrt(1-1.42*w*(1-w)) if index>=period/2 else 1
        for socket,omega,initial in offsets:
            socket.default_value = initial-omega*index/24
        attrs = liquid.data.attributes
        for start,name in ((3,"windA"),(6,"windB")):
            attrs.new(name,"FLOAT_VECTOR","POINT").data.foreach_set("vector",fields[:,start:start+3].copy().ravel())
        for name,values in (("wallDistance",gap),("wind",1-.91*np.clip(fields[:,0]*coverage*.3,0,1)),
                            ("shelter",np.clip(1-gap*scale/.35,0,1))):
            attrs.new(name,"FLOAT","POINT").data.foreach_set("value",values.astype(np.float32))
    return update
