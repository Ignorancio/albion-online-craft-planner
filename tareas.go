// Guardar este archivo como: tareas.go
package main

import (
	"fmt"
	"time"
)

// IniciarMonitoreoPrecios arranca el bucle infinito que consulta la API cada X tiempo.
func IniciarMonitoreoPrecios(intervalo time.Duration, archivoOutput string) {
	ticker := time.NewTicker(intervalo)
	defer ticker.Stop()

	// Consulta inicial de arranque
	fmt.Printf("[%s] Ejecutando consulta inicial de arranque...\n", time.Now().Format("15:04:05"))
	ejecutarConsulta(archivoOutput)

	fmt.Printf("Servidor en espera. Próxima consulta en %v...\n\n", intervalo)

	// Bucle infinito que escucha al Ticker
	for tiempoActual := range ticker.C {
		fmt.Printf("[%s] Intervalo cumplido. Iniciando actualización...\n", tiempoActual.Format("15:04:05"))

		ejecutarConsulta(archivoOutput)

		fmt.Printf("Servidor en espera. Próxima consulta en %v...\n\n", intervalo)
	}
}

// función interna auxiliar para ejecutar la tarea y capturar errores sin romper el servidor
func ejecutarConsulta(archivo string) {
	err := ObtenerYFiltrarPrecios(archivo)
	if err != nil {
		fmt.Printf("[ALERTA DE ERROR]: %v\n", err)
		return
	}
	fmt.Println("-> Archivo JSON actualizado correctamente.")
}
