"""Gravity-capillary bands evaluated in two overlapping material charts."""
import math
import numpy as np


def sea(material, scale, interface, glint, fresnel, boundary, mix, absorb, surface):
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

    phase = nodes.new("ShaderNodeValue").outputs[0]
    charts = [attr(name)["Vector"] for name in ("windA","windB")]
    shore = attr("shelter")["Fac"]
    offsets = []
    total = None
    for length,across,drift,height,coastal in (
        (.156,.34,.21,.0074,.17),(.055,.48,-.38,.0023,.85),(.019,.71,.24,.00053,1.65)):
        k = math.tau/length
        speed = math.sqrt(9.81/k+.000073*k)
        samples = []
        for chart in charts:
            add = nodes.new("ShaderNodeVectorMath")
            add.operation = "ADD"
            link(chart,add.inputs[0])
            offsets.append((add.inputs[1],speed/scale,drift))
            stretch = nodes.new("ShaderNodeVectorMath")
            stretch.operation = "MULTIPLY"
            stretch.inputs[1].default_value = (across,1,.74)
            link(add.outputs[0],stretch.inputs[0])
            noise = nodes.new("ShaderNodeTexNoise")
            noise.inputs["Scale"].default_value = 1.13*scale/length
            noise.inputs["Detail"].default_value = 1.35
            link(stretch.outputs[0],noise.inputs[0])
            samples.append(noise.outputs["Fac"])
        blend = nodes.new("ShaderNodeMixRGB")
        # MixRGB gives socket 2 the phase weight. Chart A resets at zero.
        for i,socket in enumerate([phase,samples[1],samples[0]]):
            link(socket,blend.inputs[i])
        weight = op("ADD",height,op("MULTIPLY",shore,height*(coastal-1)))
        band = op("MULTIPLY",weight,op("SUBTRACT",blend.outputs[0],.5))
        total = band if total is None else op("ADD",total,band)
    total = op("MULTIPLY",total,attr("wind")["Fac"])
    for strength,targets in ((1.,(glint,fresnel)),(.46,(interface,))):
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = strength/scale
        link(total,bump.inputs["Height"])
        for target in targets:
            link(bump.outputs["Normal"],target.inputs["Normal"])

    def update(liquid, index, period, fields, coverage, gap):
        phase.default_value = math.sin(math.pi*(index%period)/period)**2
        for socket,speed,drift in offsets:
            t = speed*index/24
            socket.default_value = (drift*t,-t,0)
        attrs = liquid.data.attributes
        for start,name in ((3,"windA"),(6,"windB")):
            attrs.new(name,"FLOAT_VECTOR","POINT").data.foreach_set("vector",fields[:,start:start+3].copy().ravel())
        for name,values in (("wind",1-.91*np.clip(fields[:,0]*coverage*.3,0,1)),
                            ("shelter",np.clip(1-gap*scale/.35,0,1))):
            attrs.new(name,"FLOAT","POINT").data.foreach_set("value",values.astype(np.float32))
    return update
