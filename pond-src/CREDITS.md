# Credits

Splash artwork: DOGWALK – CC-BY-SA – studio.blender.org

The 3D Pomps Pond page (/pond/) uses models and textures adapted from the Blender 4.5 LTS splash scene, which Blender Studio made from its open game DOGWALK.
Licence: Creative Commons Attribution-ShareAlike 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
The adapted models and textures in `public/dw/` are shared under the same licence. The page's own code is not part of that licence.

## Changes made
1. Exported from the .blend to glTF, then re-packed by `tools/pack-kit.mjs`: pieces picked and re-rooted, blended alpha set to cut-out at 0.42, duplicate data merged, textures resized to 512 px WebP.
2. Placed, scaled and recoloured by season in code (crowns, snow, ice).
3. Paper, snow, water, ice, path, grass and bark textures resized to WebP.

## Pieces used (original names in the splash scene)
| In the page | Original | Source export |
|---|---|---|
| pine | tree_foliage_branch_large, NurbsPath trunk | Collection_6 |
| stump, stumpSnow | tree_stump_center_003, tree_stump_hull_003, tree_stump_snow_003 | Collection_6 |
| bushlet | bushlets_branched_001-003 | Collection_6 |
| shrooms | tree_shroom_0* | Collection_6 |
| birchA, birchB, birchC | birch_002, birch_004, birch_005 | own files |
| boulder | boulder_002 | own file |
| bush | bush_top_001 | own file |
| root | root_02 | own file |
| snowman | snowman | own file |
| dogwoodA, dogwoodB, dogwoodC | dogwood_001, dogwood_002, dogwood_005 | Background |
| fanA, fanB | bushlets_blue_fan_002, bushlets_blue_fan_004 | Background |
| grassA-E | grass_001, grass_004, grass_006, grass_010, grass_013 | Background |
| textures | paper, paper normal, snow, water normal, ice crack, tear, path, path snow, grass, bark | splash scene textures |

Everything else in the park (ground, water, bathhouse, dock, gate, lot, cars, set pieces, far woods) is made in code for this page.
