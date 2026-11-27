/**
 * Endereço da API (EX4). Ajuste aqui se a API rodar em outra máquina/porta.
 * Também pode ser alterado em tempo de execução: localStorage.setItem('ra.apiUrl', 'http://IP:3000/api')
 */
export const API_URL = localStorage.getItem('ra.apiUrl') || 'http://localhost:3000/api';
