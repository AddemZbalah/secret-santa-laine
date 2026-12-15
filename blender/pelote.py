"""Pelote de laine réaliste (image utilisée sur le site).

Lancer :  blender -b --factory-startup -P blender/pelote.py -- <chemin absolu>/pelote.png [apercu]

Principe : une boule de laine est faite de « bandes » de brins parallèles enroulés autour d'une sphère,
chaque bande dans une direction différente. Chaque brin est lui-même fait de 2 fils torsadés l'un autour de l'autre.
"""
import math
import random
import sys

import bpy
from mathutils import Vector

random.seed(7)
sortie = sys.argv[sys.argv.index('--') + 1]
apercu = 'apercu' in sys.argv

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- Rendu ----------
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for type_gpu in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = type_gpu
    except TypeError:
        continue
    prefs.get_devices()
    if any(d.type == type_gpu for d in prefs.devices):
        break
for appareil in prefs.devices:
    appareil.use = appareil.type != 'CPU'
scene.cycles.device = 'GPU'
scene.cycles.samples = 24 if apercu else 160
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 300 if apercu else 640
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'
try:
    scene.view_settings.look = 'AgX - Medium High Contrast'
except TypeError:
    pass
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'

# ---------- Matière : laine crème, douce (sheen) avec un léger duvet (bosses de bruit) ----------
laine = bpy.data.materials.new('Laine')
laine.use_nodes = True
noeuds = laine.node_tree.nodes
liens = laine.node_tree.links
bsdf = noeuds['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.86, 0.76, 0.6, 1)
bsdf.inputs['Roughness'].default_value = 0.95
bsdf.inputs['Sheen Weight'].default_value = 1.0
bsdf.inputs['Sheen Roughness'].default_value = 0.45
bsdf.inputs['Subsurface Weight'].default_value = 0.15
bruit = noeuds.new('ShaderNodeTexNoise')
bruit.inputs['Scale'].default_value = 260
bruit.inputs['Detail'].default_value = 8
relief = noeuds.new('ShaderNodeBump')
relief.inputs['Strength'].default_value = 0.35
liens.new(bruit.outputs['Fac'], relief.inputs['Height'])
liens.new(relief.outputs['Normal'], bsdf.inputs['Normal'])

# ---------- Les brins ----------
R = 1.0  # rayon de la boule
EPAIS = 0.021  # épaisseur d'un fil
ECART = 0.021  # distance entre les 2 fils torsadés et le centre du brin
TOURS = 46  # nombre de torsades sur un tour de boule

courbe = bpy.data.curves.new('Brins', 'CURVE')
courbe.dimensions = '3D'
courbe.bevel_depth = EPAIS
courbe.bevel_resolution = 2


def ajouter_brin(axe, latitude, rayon):
    """Un brin = un cercle sur la sphère (autour de « axe », à la latitude donnée), fait de 2 fils torsadés."""
    axe = axe.normalized()
    u = axe.orthogonal().normalized()
    v = axe.cross(u)
    h = rayon * math.sin(latitude)  # hauteur du cercle le long de l'axe
    r = rayon * math.cos(latitude)  # rayon du cercle
    n = 520
    for phase in (0, math.pi):
        spline = courbe.splines.new('POLY')
        spline.points.add(n)
        for i in range(n + 1):
            t = 2 * math.pi * i / n
            centre = axe * h + (u * math.cos(t) + v * math.sin(t)) * r
            tangente = -u * math.sin(t) + v * math.cos(t)
            normale = centre.normalized()
            binormale = tangente.cross(normale)
            angle = TOURS * t + phase
            p = centre + (normale * math.cos(angle) + binormale * math.sin(angle)) * ECART
            spline.points[i].co = (p.x, p.y, p.z, 1)
        spline.use_cyclic_u = True


# 8 bandes, chacune dans une direction au hasard, posées les unes sur les autres (rayon qui grandit)
for bande in range(8):
    axe = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))
    rayon = R + 0.035 * bande
    for j in range(-5, 6):
        ajouter_brin(axe, math.radians(j * 4.6), rayon)

brins = bpy.data.objects.new('Brins', courbe)
brins.data.materials.append(laine)
scene.collection.objects.link(brins)

# Le cœur de la boule (comble les trous entre les brins)
bpy.ops.mesh.primitive_uv_sphere_add(radius=R - 0.02, segments=64, ring_count=32)
coeur = bpy.context.active_object
coeur.data.materials.append(laine)
bpy.ops.object.shade_smooth()

# ---------- Lumières : chaude en haut à gauche, douce en face, contre-jour pour le duvet ----------
def lumiere(nom, position, puissance, couleur, taille):
    donnees = bpy.data.lights.new(nom, 'AREA')
    donnees.energy = puissance
    donnees.color = couleur
    donnees.size = taille
    objet = bpy.data.objects.new(nom, donnees)
    objet.location = position
    objet.rotation_euler = (Vector((0, 0, 0)) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(objet)


lumiere('Principale', (-3.5, -4.5, 4.5), 900, (1.0, 0.86, 0.68), 3)
lumiere('Douce', (4.5, -4, 0.5), 260, (1.0, 0.92, 0.85), 4)
lumiere('ContreJour', (1.5, 5, 3.5), 700, (1.0, 0.8, 0.6), 2)

monde = bpy.data.worlds.new('Monde')
monde.use_nodes = True
monde.node_tree.nodes['Background'].inputs['Color'].default_value = (0.35, 0.2, 0.15, 1)
monde.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4
scene.world = monde

# ---------- Caméra orthographique, de face ----------
camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 2 * (R + 0.035 * 8 + 0.06)
camera.location = (0, -10, 0)
camera.rotation_euler = (math.pi / 2, 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera

scene.render.filepath = sortie
bpy.ops.render.render(write_still=True)
