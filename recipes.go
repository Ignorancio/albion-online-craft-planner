package main

type MaterialQuality struct {
	MaterialName string `json:"material_name"`
	Quantity     int    `json:"quantity"`
}

type Recipe struct {
	ItemID    string            `json:"item_id"`
	BonusCity string            `json:"bonus_city"`
	Materials []MaterialQuality `json:"materials"`
}
