using System.ComponentModel.DataAnnotations;

namespace LanchoneteApi.DTOs;

public class ItemPedidoCreateDto
{
    [Range(1, int.MaxValue, ErrorMessage = "ProdutoId inválido.")]
    public int ProdutoId { get; set; }

    [Range(1, 100, ErrorMessage = "A quantidade deve ser entre 1 e 100.")]
    public int Quantidade { get; set; }
}

public class PedidoCreateDto
{
    [Required]
    [MinLength(1, ErrorMessage = "O pedido deve conter ao menos um item.")]
    public List<ItemPedidoCreateDto> Itens { get; set; } = new();
}

public class PedidoStatusUpdateDto
{
    [Required]
    [MaxLength(30)]
    public string Status { get; set; } = string.Empty;
}

public class ItemPedidoResponseDto
{
    public int ProdutoId { get; set; }
    public string NomeProduto { get; set; } = string.Empty;
    public int Quantidade { get; set; }
    public decimal PrecoUnitario { get; set; }
    public decimal Subtotal => PrecoUnitario * Quantidade;
}

public class PedidoResponseDto
{
    public int Id { get; set; }
    public DateTime DataPedido { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal ValorTotal { get; set; }
    public List<ItemPedidoResponseDto> Itens { get; set; } = new();
}