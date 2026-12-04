using System.ComponentModel.DataAnnotations;

namespace LanchoneteApi.DTOs;

public class ProdutoCreateDto
{
    [Required(ErrorMessage = "O nome do item é obrigatório.")]
    [MaxLength(100)]
    public string Nome { get; set; } = string.Empty;

    [MaxLength(255)]
    public string? Descricao { get; set; }

    [Required(ErrorMessage = "A categoria é obrigatória (ex.: Lanche ou Bebida) .")]
    [MaxLength(30)]
    public string Categoria { get; set; } = string.Empty;

    [Range(0.01, 9999.99, ErrorMessage = "O preço deve ser maior que zero.")]
    public decimal Preco { get; set; }

    public bool Disponivel { get; set; } = true;
}

public class ProdutoUpdateDto : ProdutoCreateDto { }

public class ProdutoResponseDto
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public string Categoria { get; set; }
    public decimal Preco { get; set; }
    public bool Disponivel { get; set; }
}