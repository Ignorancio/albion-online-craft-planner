package main

import (
	"fmt"
	"net/http"
	"strings"
	"time"
)

type ItemPrecio struct {
	ItemID           string `json:"item_id"`
	City             string `json:"city"`
	Quality          int    `json:"quality"`
	SellPriceMin     int    `json:"sell_price_min"`
	SellPriceMinDate string `json:"sell_price_min_date"`
	SellPriceMax     int    `json:"sell_price_max"`
	SellPriceMaxDate string `json:"sell_price_max_date"`
	BuyPriceMin      int    `json:"buy_price_min"`
	BuyPriceMinDate  string `json:"buy_price_min_date"`
	BuyPriceMax      int    `json:"buy_price_max"`
	BuyPriceMaxDate  string `json:"buy_price_max_date"`
}

func generateFullItemIDs(items []string) []string {
	var listaItems []string
	for _, item := range items {
		for tier := 7; tier <= 8; tier++ {
			for enchant := 0; enchant <= 2; enchant++ {
				var sb strings.Builder
				sb.WriteString(fmt.Sprintf("T%d_%s", tier, item))
				if enchant > 0 {
					sb.WriteString(fmt.Sprintf("@%d", enchant))
				}
				listaItems = append(listaItems, sb.String())
			}
		}
	}
	return listaItems
}

func chunkAndJoin(items []string, chunkSize int) []string {
	var chunks []string

	var currentBlock strings.Builder

	for _, item := range items {
		if len(item) > chunkSize {
			continue
		}

		separatorLen := 0
		if currentBlock.Len() > 0 {
			separatorLen = 1
		}

		if currentBlock.Len()+separatorLen+len(item) > chunkSize {
			chunks = append(chunks, currentBlock.String())
			currentBlock.Reset()
		}

		if currentBlock.Len() > 0 {
			currentBlock.WriteString(",")
		}
		currentBlock.WriteString(item)
	}
	if currentBlock.Len() > 0 {
		chunks = append(chunks, currentBlock.String())
	}

	return chunks
}

func RequestItemPrices() {
	// Ejemplo de uso de la función para generar IDs completos
	item := []string{"2H_WARBOW", "HEAD_LEATHER_SET3"}
	fullItemIDs := generateFullItemIDs(item)
	itemsChunked := chunkAndJoin(fullItemIDs, 4004)

	urlBase := "https://west.albion-online-data.com/api/v2/stats/history/"
	params := "?locations=Blackmarket&time-scale=1"
	//total := 3991//3950 uno mas exacto

	var allPrices []ItemPrecio
	client := &http.Client{Timeout: 15 * time.Second}

}
