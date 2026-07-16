// Guardar este archivo como: main.go
package main

import (
	"fmt"
	"time"
)

func maina() {
	fmt.Println("=== [START] Servidor Multitarea de Albion Online ===")

	// Configuración de la tarea de precios
	archivoPrecios := "precios_filtrados_albion.json"
	frecuencia := 5 * time.Minute // Ajusta el tiempo que gustes (ej. 30 * time.Second para pruebas)

	// ---- INVOCACIÓN DE LA FUNCIONALIDAD ----
	// Ejecutamos el monitoreo de precios en segundo plano (bucle continuo)
	IniciarMonitoreoPrecios(frecuencia, archivoPrecios)

	// Nota: Si agregas más bucles infinitos en el futuro,
	// usaremos "goroutines" (go IniciarMonitoreoPrecios(...)) para que corran a la vez.
}
