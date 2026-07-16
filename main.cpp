#include <iostream>
#include <algorithm> // Para std::max
#include <iomanip>   // Para std::setprecision y std::fixed

// Función principal actualizada con Foco y Bono Diario
double calcularRRR(int calidadZona, int nivelPoder, bool usarFoco, int bonoDiario) {
    // 1. Modificador por Calidad de Zona: +5 por cada nivel encima de 1
    double bonoCalidad = 5.0 * (calidadZona - 1);

    // 2. Bono Base por Nivel de Poder: Comienza en 1 y suma progresivamente
    double bonoPoder = 1.0;
    for (int k = 1; k < nivelPoder; ++k) {
        bonoPoder += std::max(10.75 - k, 5.75);
    }

    // 3. Modificadores adicionales (Foco y Bono Diario)
    // El foco suma exactamente 59 puntos al bono de producción
    double bonoFoco = usarFoco ? 59.0 : 0.0; 

    // 4. Bono Total
    double bonoTotal = bonoCalidad + bonoPoder + bonoFoco + bonoDiario;

    // 5. Tasa de Retorno de Recursos (Fórmula: Total / (100 + Total))
    double rrr = (bonoTotal / (100.0 + bonoTotal)) * 100.0;

    return rrr;
}

int main() {
    int calidad, poder, opcionFoco, bonoDiario;
    bool usarFoco;

    std::cout << "=== Calculadora Avanzada de RRR para Hideouts ===\n\n";

    // Capturar entradas del usuario
    std::cout << "Ingresa la Calidad de la Zona (1-6): ";
    std::cin >> calidad;

    std::cout << "Ingresa el Nivel de Poder del Hideout (1-9): ";
    std::cin >> poder;

    std::cout << "¿Usar Foco? (1 para Si, 0 para No): ";
    std::cin >> opcionFoco;
    usarFoco = (opcionFoco == 1);

    std::cout << "Ingresa el Bono Diario activo (0, 10 o 20): ";
    std::cin >> bonoDiario;

    // Validaciones básicas
    if (calidad < 1 || calidad > 6 || poder < 1 || poder > 9) {
        std::cerr << "\nError: La Calidad debe ser 1-6 y el Poder 1-9.\n";
        return 1;
    }
    if (bonoDiario != 0 && bonoDiario != 10 && bonoDiario != 20) {
        std::cerr << "\nError: El bono diario debe ser 0, 10 o 20.\n";
        return 1;
    }

    // Ejecutar el cálculo
    double rrrCalculado = calcularRRR(calidad, poder, usarFoco, bonoDiario);

    // Ajuste a 2 decimales
    std::cout << std::fixed << std::setprecision(2);
    
    std::cout << "\n--- Resultados ---\n";
    std::cout << "Calidad de Zona  : " << calidad << "\n";
    std::cout << "Nivel de Poder   : " << poder << "\n";
    std::cout << "Foco Activo      : " << (usarFoco ? "Si (+59)" : "No") << "\n";
    std::cout << "Bono Diario      : +" << bonoDiario << "\n";
    std::cout << "------------------\n";
    std::cout << "Tasa RRR Final   : " << rrrCalculado << "%\n";
    std::cout << "------------------\n";

    return 0;
}