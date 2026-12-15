"""Chat tricoté (amigurumi) qui joue avec la pelote. Rendu en 4 calques pour l'animer sur le site.

Lancer :  blender -b --factory-startup -P blender/chat.py -- <dossier de sortie absolu> [apercu]

Principe : un amigurumi est fait de morceaux tricotés en rond, puis cousus ensemble.
On fait pareil : des boules (tête, corps, cuisses, oreilles) et des tubes (pattes, queue),
couverts d'une matière « tricot » : des mailles en V dessinées avec des nœuds de shader.
Chaque calque (queue, corps, tête, patte) est rendu seul sur un fond transparent :
sur le site, on superpose les 4 images et on fait tourner la tête, la patte et la queue.
Le fichier chat.json donne la taille des images et les points de rotation (pivots) en pixels.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

dossier = sys.argv[sys.argv.index('--') + 1]
apercu = 'apercu' in sys.argv
os.makedirs(dossier, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- Rendu (comme pour la pelote) ----------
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
scene.cycles.samples = 32 if apercu else 192
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'
try:
    scene.view_settings.look = 'AgX - Medium High Contrast'
except TypeError:
    pass
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'

# Couleurs de la laine (valeurs « linéaires » de Blender)
BEIGE = (0.7, 0.58, 0.44, 1)
GRIS = (0.36, 0.33, 0.31, 1)
ORANGE = (0.8, 0.38, 0.12, 1)

# Taille d'une maille, en unités Blender
MAILLE_L = 0.085  # largeur
MAILLE_H = 0.07  # hauteur d'un rang


# ---------- Matière « tricot » ----------
def matiere_tricot():
    """Les coordonnées UV sont comptées en mailles : u = numéro de colonne, v = numéro de rang.
    Dans chaque maille, on dessine un V (2 jambes en biais) qui sert de relief, et on colore la maille entière."""
    m = bpy.data.materials.new('Tricot')
    m.use_nodes = True
    N = m.node_tree.nodes
    L = m.node_tree.links
    bsdf = N['Principled BSDF']

    def calcul(op, a, b=0.0, c=0.0):
        noeud = N.new('ShaderNodeMath')
        noeud.operation = op
        for i, x in enumerate((a, b, c)):
            if isinstance(x, (int, float)):
                noeud.inputs[i].default_value = x
            else:
                L.new(x, noeud.inputs[i])
        return noeud.outputs[0]

    xyz = N.new('ShaderNodeSeparateXYZ')
    L.new(N.new('ShaderNodeTexCoord').outputs['UV'], xyz.inputs[0])
    u, v = xyz.outputs['X'], xyz.outputs['Y']

    # Le V d'une maille : chaque jambe s'écarte du centre en montant
    fu = calcul('SUBTRACT', calcul('FRACT', u), 0.5)  # -0.5 à 0.5 dans la largeur de la maille
    fv = calcul('FRACT', v)  # 0 (bas) à 1 (haut) dans la hauteur du rang
    axe = calcul('MULTIPLY_ADD', fv, 0.3, 0.07)
    ecart = calcul('DIVIDE', calcul('SUBTRACT', calcul('ABSOLUTE', fu), axe), 0.17)
    jambe = calcul('MAXIMUM', calcul('SUBTRACT', 1, calcul('MULTIPLY', ecart, ecart)), 0)
    e = calcul('MULTIPLY_ADD', fv, 2, -1)
    bouts = calcul('SQRT', calcul('MAXIMUM', calcul('SUBTRACT', 1, calcul('MULTIPLY', e, e)), 0))
    hauteur = calcul('POWER', calcul('MULTIPLY', jambe, bouts), 0.6)

    # Couleur maille par maille : rayures grises, taches rousses, léger chiné
    graine = calcul('MULTIPLY', N.new('ShaderNodeObjectInfo').outputs['Random'], 50)
    colonne = calcul('FLOOR', u)
    rang = calcul('FLOOR', v)

    def position(eu, ev, decalage):
        pos = N.new('ShaderNodeCombineXYZ')
        L.new(calcul('MULTIPLY', colonne, eu), pos.inputs[0])
        L.new(calcul('MULTIPLY', rang, ev), pos.inputs[1])
        L.new(calcul('ADD', graine, decalage), pos.inputs[2])
        return pos.outputs[0]

    def bruit(eu, ev, decalage):
        texture = N.new('ShaderNodeTexNoise')
        texture.inputs['Scale'].default_value = 1
        texture.inputs['Detail'].default_value = 1
        L.new(position(eu, ev, decalage), texture.inputs['Vector'])
        return texture.outputs['Fac']

    # Rayures tigrées : une bande grise tous les 5 rangs environ, rendue ondulée par un bruit
    phase = calcul('MULTIPLY_ADD', rang, 2 * math.pi / 5, calcul('MULTIPLY', bruit(0.08, 0.05, 0), 6))
    rayure = calcul('GREATER_THAN', calcul('SINE', phase), 0.45)
    tache = calcul('GREATER_THAN', bruit(0.09, 0.09, 7.3), 0.64)
    chine = N.new('ShaderNodeTexWhiteNoise')
    L.new(position(1, 1, 3.1), chine.inputs['Vector'])

    def melange(facteur, a, b):
        noeud = N.new('ShaderNodeMix')
        noeud.data_type = 'RGBA'
        L.new(facteur, noeud.inputs['Factor'])
        for prise, x in zip([s for s in noeud.inputs if s.type == 'RGBA'], (a, b)):
            if isinstance(x, tuple):
                prise.default_value = x
            else:
                L.new(x, prise)
        return [s for s in noeud.outputs if s.type == 'RGBA'][0]

    couleur = melange(tache, melange(rayure, BEIGE, GRIS), ORANGE)
    lumiere = calcul(
        'MULTIPLY',
        calcul('MULTIPLY_ADD', hauteur, 0.4, 0.6),  # plus sombre au creux des mailles
        calcul('MULTIPLY_ADD', chine.outputs['Value'], 0.12, 0.94),
    )
    teinte = N.new('ShaderNodeVectorMath')
    teinte.operation = 'SCALE'
    L.new(couleur, teinte.inputs[0])
    L.new(lumiere, teinte.inputs['Scale'])
    L.new(teinte.outputs['Vector'], bsdf.inputs['Base Color'])

    # Relief : le V de la maille + un duvet de fibres
    duvet = N.new('ShaderNodeTexNoise')
    duvet.inputs['Scale'].default_value = 300
    duvet.inputs['Detail'].default_value = 8
    relief = N.new('ShaderNodeBump')
    relief.inputs['Strength'].default_value = 0.8
    relief.inputs['Distance'].default_value = 0.02
    L.new(calcul('MULTIPLY_ADD', duvet.outputs['Fac'], 0.25, hauteur), relief.inputs['Height'])
    L.new(relief.outputs['Normal'], bsdf.inputs['Normal'])

    bsdf.inputs['Roughness'].default_value = 0.95
    bsdf.inputs['Sheen Weight'].default_value = 1.0
    bsdf.inputs['Sheen Roughness'].default_value = 0.45
    bsdf.inputs['Subsurface Weight'].default_value = 0.1
    return m


def matiere_simple(nom, couleur, rugosite, duvet=0.0):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = couleur
    bsdf.inputs['Roughness'].default_value = rugosite
    bsdf.inputs['Sheen Weight'].default_value = duvet
    return m


TRICOT = matiere_tricot()
YEUX = matiere_simple('Yeux', (0.01, 0.008, 0.008, 1), 0.06)
ROSE = matiere_simple('Rose', (0.8, 0.36, 0.4, 1), 0.85, duvet=1.0)
BRODERIE = matiere_simple('Broderie', (0.12, 0.05, 0.04, 1), 0.8, duvet=0.6)


# ---------- Les morceaux ----------
def objet(nom, bm, matiere):
    """Transforme le maillage bmesh en objet lisse avec sa matière."""
    for face in bm.faces:
        face.smooth = True
    maillage = bpy.data.meshes.new(nom)
    bm.to_mesh(maillage)
    bm.free()
    resultat = bpy.data.objects.new(nom, maillage)
    resultat.data.materials.append(matiere)
    scene.collection.objects.link(resultat)
    return resultat


def boule(nom, centre, taille, effile=0.0, sol=None, rotation=(0, 0, 0), matiere=TRICOT, mailles=True):
    """Une boule tricotée en rond. taille = demi-largeur, demi-profondeur, demi-hauteur.
    effile < 0 : plus étroite en haut. sol : hauteur du monde où l'on aplatit le dessous (le chat est assis)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1, calc_uvs=True)

    # v doit aller de 0 (en bas) à 1 (en haut), et la couture (u = 0) doit être derrière (côté +Y)
    sommet = max(bm.verts, key=lambda s: s.co.z)
    if sommet.link_loops[0][uv].uv.y < 0.5:
        for face in bm.faces:
            for coin in face.loops:
                coin[uv].uv.y = 1 - coin[uv].uv.y
    couture = Vector()
    for face in bm.faces:
        for coin in face.loops:
            if coin[uv].uv.x < 1e-4 and abs(coin.vert.co.z) < 0.99:
                couture += coin.vert.co
    angle = math.pi / 2 - math.atan2(couture.y, couture.x)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(angle, 3, 'Z'))

    sx, sy, sz = taille
    for s in bm.verts:
        k = 1 + effile * s.co.z
        s.co = Vector((s.co.x * sx * k, s.co.y * sy * k, s.co.z * sz))
        if sol is not None:
            s.co.z = max(s.co.z, sol - centre[2])

    # UV en mailles : nombre de colonnes = tour / largeur d'une maille, rangs = demi-tour / hauteur d'un rang
    colonnes = round(math.pi * (sx + sy) / MAILLE_L)
    rangs = round(math.pi * ((sx + sy) / 2 + sz) / 2 / MAILLE_H)
    if mailles:
        for face in bm.faces:
            for coin in face.loops:
                coin[uv].uv.x *= colonnes
                coin[uv].uv.y *= rangs

    resultat = objet(nom, bm, matiere)
    resultat.location = centre
    resultat.rotation_euler = rotation
    return resultat


def tube(nom, points, rayons, cotes=40):
    """Un tube tricoté qui suit un chemin (patte, queue), aux bouts arrondis. Les rangs vont du 1er point au dernier."""
    t0 = (points[1] - points[0]).normalized()
    t1 = (points[-1] - points[-2]).normalized()
    angles = [math.radians(a) for a in (88, 75, 60, 45, 30, 15)]  # quart de cercle pour arrondir les bouts
    pts = [points[0] - t0 * rayons[0] * math.sin(a) for a in angles]
    pts += points + [points[-1] + t1 * rayons[-1] * math.sin(a) for a in reversed(angles)]
    rs = [rayons[0] * math.cos(a) for a in angles] + rayons + [rayons[-1] * math.cos(a) for a in reversed(angles)]

    distances = [0.0]
    for i in range(1, len(pts)):
        distances.append(distances[-1] + (pts[i] - pts[i - 1]).length)
    colonnes = max(6, round(2 * math.pi * sum(rayons) / len(rayons) / MAILLE_L))

    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    anneaux = []
    normale = Vector((0, 1, 0))  # la couture part vers l'arrière, on ne la voit pas
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        normale = (normale - t * normale.dot(t)).normalized()
        binormale = t.cross(normale)
        anneaux.append([
            bm.verts.new(p + (normale * math.cos(a) + binormale * math.sin(a)) * rs[i])
            for a in (2 * math.pi * j / cotes for j in range(cotes))
        ])

    for i in range(len(pts) - 1):
        for j in range(cotes):
            face = bm.faces.new((anneaux[i][j], anneaux[i][(j + 1) % cotes], anneaux[i + 1][(j + 1) % cotes], anneaux[i + 1][j]))
            for coin, (jj, ii) in zip(face.loops, ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))):
                coin[uv].uv = (jj / cotes * colonnes, distances[ii] / MAILLE_H)

    # On ferme les 2 bouts avec un point au centre
    for anneau, pointe, ii in ((anneaux[0], points[0] - t0 * rayons[0], 0), (anneaux[-1], points[-1] + t1 * rayons[-1], -1)):
        centre = bm.verts.new(pointe)
        for j in range(cotes):
            face = bm.faces.new((centre, anneau[j], anneau[(j + 1) % cotes]))
            for coin in face.loops:
                coin[uv].uv = ((j + 0.5) / cotes * colonnes, distances[ii] / MAILLE_H)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return objet(nom, bm, TRICOT)


def lisser(controles, n=24):
    """Courbe douce (Catmull-Rom) qui passe par tous les points de contrôle."""
    P = [controles[0]] + controles + [controles[-1]]
    resultat = []
    for k in range(len(controles) - 1):
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        for s in range(n):
            t = s / n
            resultat.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t))
    resultat.append(controles[-1])
    return resultat


def surface(x, z):
    """Le point de la tête vu de face en (x, z), et la normale à cet endroit (lancer de rayon)."""
    bpy.context.view_layer.update()
    _, position, normale, *_ = scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, -5, z)), Vector((0, 1, 0)))
    return position, normale


# ---------- Le chat (le sol est à z = 0, il regarde vers -Y, c'est-à-dire vers la caméra) ----------
# La tête et son visage
tete = boule('Tete', (0, -0.12, 1.82), (0.8, 0.68, 0.64), effile=-0.08)
visage = []
for x in (-0.29, 0.29):
    position, normale = surface(x, 1.86)
    oeil = boule('Oeil', position + normale * 0.03, (0.1, 0.07, 0.1), matiere=YEUX, mailles=False)
    oeil.rotation_euler = normale.to_track_quat('Y', 'Z').to_euler()
    visage.append(oeil)
position, normale = surface(0, 1.72)
nez = boule('Nez', position + normale * 0.01, (0.075, 0.04, 0.05), effile=0.5, matiere=ROSE, mailles=False)
visage.append(nez)

# La bouche brodée : un trait sous le nez, puis un « w »
fil = bpy.data.curves.new('Bouche', 'CURVE')
fil.dimensions = '3D'
fil.bevel_depth = 0.013
fil.bevel_resolution = 2


def trait(points):
    spline = fil.splines.new('POLY')
    spline.points.add(len(points) - 1)
    for point, p in zip(spline.points, points):
        point.co = (p.x, p.y, p.z, 1)


trait([surface(0, z)[0] + Vector((0, -0.006, 0)) for z in (1.69, 1.665, 1.64)])
sourire = []
for i in range(41):
    x = -0.14 + 0.28 * i / 40
    position, normale = surface(x, 1.64 - 0.035 * math.sin(math.pi * abs(x) / 0.14))
    sourire.append(position + normale * 0.006)
trait(sourire)
bouche = bpy.data.objects.new('Bouche', fil)
bouche.data.materials.append(BRODERIE)
scene.collection.objects.link(bouche)

oreilles = [
    boule('Oreille', (cote * 0.48, -0.05, 2.38), (0.24, 0.11, 0.28), effile=-0.75, rotation=(0.15, cote * 0.42, 0))
    for cote in (-1, 1)
]

# Le corps (en forme de poire), les cuisses et les pieds arrière
corps = boule('Corps', (0, 0.05, 0.72), (0.7, 0.6, 0.78), effile=-0.28, sol=0)
cuisses = [boule('Cuisse', (cote * 0.52, 0.0, 0.32), (0.3, 0.45, 0.32), sol=0) for cote in (-1, 1)]
pieds = [boule('Pied', (cote * 0.62, -0.42, 0.1), (0.15, 0.24, 0.1), sol=0) for cote in (-1, 1)]

# Les pattes avant : un tube qui monte du bout de la patte (au sol) jusqu'à l'épaule
pattes = []
epaules = []
for cote in (-1, 1):
    bout = Vector((cote * 0.27, -0.5, 0.19))
    epaule = Vector((cote * 0.27, -0.32, 1.12))
    points = [bout.lerp(epaule, i / 16) for i in range(17)]
    rayons = [0.155 + 0.035 * max(0.0, 1 - i / 5) for i in range(17)]
    pattes.append(tube('Patte', points, rayons))
    epaules.append(epaule)

# La queue dressée derrière, à gauche, en point d'interrogation
base_queue = Vector((-0.35, 0.55, 0.35))
chemin = lisser([
    base_queue,
    Vector((-0.75, 0.5, 0.55)),
    Vector((-0.95, 0.45, 1.0)),
    Vector((-0.9, 0.4, 1.45)),
    Vector((-0.7, 0.35, 1.7)),
    Vector((-0.55, 0.35, 1.65)),
])
queue = tube('Queue', chemin, [0.13 - 0.03 * i / (len(chemin) - 1) for i in range(len(chemin))])

# ---------- Les calques (dans l'ordre, de l'arrière vers l'avant) ----------
CALQUES = {
    'queue': [queue],
    'corps': [corps, *cuisses, *pieds, pattes[0]],
    'tete': [tete, *oreilles, *visage, bouche],
    'patte': [pattes[1]],
}
tous = [o for objets in CALQUES.values() for o in objets]


# ---------- Lumières (les mêmes que la pelote, un peu plus loin) ----------
def lumiere(nom, position, puissance, couleur, taille):
    donnees = bpy.data.lights.new(nom, 'AREA')
    donnees.energy = puissance
    donnees.color = couleur
    donnees.size = taille
    lampe = bpy.data.objects.new(nom, donnees)
    lampe.location = position
    lampe.rotation_euler = (Vector((0, 0, 1.3)) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(lampe)


lumiere('Principale', (-5, -6.5, 7), 1800, (1.0, 0.86, 0.68), 4)
lumiere('Douce', (6.5, -5.5, 1.8), 520, (1.0, 0.92, 0.85), 5)
lumiere('ContreJour', (2.5, 6.5, 5.5), 1400, (1.0, 0.8, 0.6), 3)

monde = bpy.data.worlds.new('Monde')
monde.use_nodes = True
monde.node_tree.nodes['Background'].inputs['Color'].default_value = (0.35, 0.2, 0.15, 1)
monde.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4
scene.world = monde

# ---------- Caméra orthographique, un peu au-dessus, cadrée au plus juste ----------
camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
camera.data.type = 'ORTHO'
camera.location = (0, -10, 1.3 + 10 * math.tan(math.radians(8)))
camera.rotation_euler = (math.radians(82), 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera
bpy.context.view_layer.update()

# On mesure le chat vu par la caméra, puis on recentre et on règle la taille de l'image
depsgraph = bpy.context.evaluated_depsgraph_get()
inverse = camera.matrix_world.inverted()
xs, ys = [], []
for o in tous:
    evalue = o.evaluated_get(depsgraph)
    maillage = evalue.to_mesh()
    for s in maillage.vertices:
        c = inverse @ (evalue.matrix_world @ s.co)
        xs.append(c.x)
        ys.append(c.y)
    evalue.to_mesh_clear()
MARGE = 0.05
largeur = max(xs) - min(xs) + 2 * MARGE
hauteur = max(ys) - min(ys) + 2 * MARGE
camera.location = camera.matrix_world @ Vector(((max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, 0))
camera.data.ortho_scale = max(largeur, hauteur)
pixels_par_unite = (300 if apercu else 760) / max(largeur, hauteur)
scene.render.resolution_x = round(largeur * pixels_par_unite)
scene.render.resolution_y = round(hauteur * pixels_par_unite)
bpy.context.view_layer.update()


def en_pixels(point):
    """Où tombe un point du monde sur l'image (en pixels, depuis le coin en haut à gauche)."""
    c = world_to_camera_view(scene, camera, Vector(point))
    return [round(c.x * scene.render.resolution_x, 1), round((1 - c.y) * scene.render.resolution_y, 1)]


infos = {
    'largeur': scene.render.resolution_x,
    'hauteur': scene.render.resolution_y,
    'pixels_par_unite': round(pixels_par_unite, 2),
    'pivots': {
        'patte': en_pixels(epaules[1]),
        'tete': en_pixels((0, -0.05, 1.35)),
        'queue': en_pixels(base_queue),
    },
    'bout_de_patte': en_pixels(Vector((0.27, -0.5, 0.19)) + Vector((0.19, 0, 0))),  # bord droit de la patte
    'sol': en_pixels((0, -0.5, 0)),
}
with open(os.path.join(dossier, 'chat.json'), 'w') as f:
    json.dump(infos, f, indent=2)
print(json.dumps(infos))

# ---------- Rendu : l'image complète (pour vérifier), puis chaque calque seul ----------
# Les autres morceaux sont complètement cachés : sinon leur ombre resterait « peinte » sur le calque
# (par exemple l'ombre de la tête sur le corps, qui se verrait quand la tête tourne sur le site).
for nom, objets in [('complet', tous), *([] if apercu else CALQUES.items())]:
    for o in tous:
        o.hide_render = o not in objets
    scene.render.filepath = os.path.join(dossier, nom + '.png')
    bpy.ops.render.render(write_still=True)
