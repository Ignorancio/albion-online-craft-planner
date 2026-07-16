// Guardar este archivo como: extractor.go
package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"
)

// generateFullResourceIDs genera de forma privada la lista de combinaciones de Tiers y Encantamientos.
func generateFullResourceIDs(tiposRecursos []string) []string {
	var listaItems []string
	for _, recurso := range tiposRecursos {
		for tier := 4; tier <= 8; tier++ {
			for enchant := 0; enchant <= 4; enchant++ {
				var sb strings.Builder
				sb.WriteString(fmt.Sprintf("T%d_%s", tier, recurso))
				if enchant > 0 {
					sb.WriteString(fmt.Sprintf("_LEVEL%d@%d", enchant, enchant))
				}
				listaItems = append(listaItems, sb.String())
			}
		}
	}
	return listaItems
}

// ObtenerYFiltrarPrecios realiza la consulta completa y escribe el JSON final filtrado en disco.
func ObtenerYFiltrarPrecios(archivoDestino string) error {
	// 1. Definir los recursos y generar la lista completa de IDs
	recursos := []string{"PLANKS", "METALBAR", "LEATHER", "CLOTH"}
	listaIDs := generateFullResourceIDs(recursos)
	todosLosIdsSeparadosPorComas := strings.Join(listaIDs, ",")

	// 2. Definir URL con los parámetros multiciudad solicitados
	urlBase := "https://west.albion-online-data.com/api/v2/stats/prices/"
	parametros := "?locations=Thetford,Martlock,FortSterling,Lymhurst&qualities=1"
	urlFinal := fmt.Sprintf("%s%s.json%s", urlBase, todosLosIdsSeparadosPorComas, parametros)

	fmt.Println("Realizando consulta a la API de Albion (West)...")
	cliente := &http.Client{Timeout: 30 * time.Second}

	respuesta, err := cliente.Get(urlFinal)
	if err != nil {
		return fmt.Errorf("error al realizar la petición: %w", err)
	}
	defer respuesta.Body.Close()

	if respuesta.StatusCode != http.StatusOK {
		return fmt.Errorf("error: código de estado HTTP %s", respuesta.Status)
	}

	// 3. Leer todo el cuerpo de la respuesta en memoria
	cuerpo, err := io.ReadAll(respuesta.Body)
	if err != nil {
		return fmt.Errorf("error al leer la respuesta de la API: %w", err)
	}

	// 4. Decodificar el JSON masivo de la API
	var todosLosPrecios []ItemPrecio
	err = json.Unmarshal(cuerpo, &todosLosPrecios)
	if err != nil {
		return fmt.Errorf("error al decodificar el JSON: %w", err)
	}

	// 5. Filtrar únicamente los pares solicitados en tu regla de negocio
	var preciosFiltrados []ItemPrecio

	for _, item := range todosLosPrecios {
		esMetalbarEnThetford := strings.Contains(item.ItemID, "METALBAR") && item.City == "Thetford"
		esLeatherEnMartlock := strings.Contains(item.ItemID, "LEATHER") && item.City == "Martlock"
		esPlanksEnFortSterling := strings.Contains(item.ItemID, "PLANKS") && item.City == "FortSterling"
		esClothEnLymhurst := strings.Contains(item.ItemID, "CLOTH") && item.City == "Lymhurst"

		if esMetalbarEnThetford || esLeatherEnMartlock || esPlanksEnFortSterling || esClothEnLymhurst {
			preciosFiltrados = append(preciosFiltrados, item)
		}
	}

	// 6. Convertir los datos filtrados a formato JSON indentado
	jsonFiltradoLimpio, err := json.MarshalIndent(preciosFiltrados, "", "  ")
	if err != nil {
		return fmt.Errorf("error al generar el JSON estructurado: %w", err)
	}

	// 7. Guardar el JSON filtrado en el archivo definitivo
	err = os.WriteFile(archivoDestino, jsonFiltradoLimpio, 0644)
	if err != nil {
		return fmt.Errorf("error al escribir el archivo: %w", err)
	}

	fmt.Printf("¡Filtro completado! De %d registros, se aislaron %d válidos.\n", len(todosLosPrecios), len(preciosFiltrados))
	return nil
}
