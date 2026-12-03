import pose, threading, sys
from concurrent.futures import ThreadPoolExecutor
jobs=[('kid',f) for f in range(62)]+[('toddler',f) for f in range(62)]+[('dog',f) for f in range(30)]
with ThreadPoolExecutor(8) as ex: list(ex.map(lambda j: pose.one(*j), jobs))
print('ALLDONE')
