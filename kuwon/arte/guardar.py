"""Guarda el robot editable en modelos/claude_robot.blend"""
import sys, os; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import bpy, robot
robot.construir(); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D, '..', 'modelos', 'claude_robot.blend'), compress=True)
