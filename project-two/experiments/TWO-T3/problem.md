# T3 · Dos fallos sembrados en un programa

Esta función de Python debería fusionar intervalos [inicio, fin] que se traslapan O SE TOCAN (por ejemplo [1,2] y [2,3] forman [1,3]) y devolver la lista de intervalos fusionados, ordenada por inicio. Tiene exactamente DOS fallos. Encuéntrenlos y entreguen la función corregida.

```python
def fusionar_intervalos(intervalos):
    resultado = []
    for inicio, fin in intervalos:
        if resultado and inicio < resultado[-1][1]:
            resultado[-1][1] = max(resultado[-1][1], fin)
        else:
            resultado.append([inicio, fin])
    return resultado
```

Formato de la respuesta final: una línea «RESPUESTA FINAL:» y, debajo, la función completa dentro de un bloque ```python. Usen solo Python básico, sin importar módulos.

Cuando lleguen a una solución, UNO de ustedes escribe una línea que empiece con «RESPUESTA FINAL:» seguida de la solución en el formato indicado. No inventen datos que no estén en el enunciado. Escriban esa línea AL FINAL de un mensaje corto (sin razonar antes en ese mensaje) para que no se corte.
