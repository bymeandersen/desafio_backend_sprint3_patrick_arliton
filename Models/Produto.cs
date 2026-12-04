using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LanchoneteApi.Models;

public class Produto
{
    public int Id { get; set; }

    [Required]
    [MaxLength(100)]
    public string Nome { get; set; } = string.Empty;

    [MaxLength(255)]
    public string? Descricao { get; set; }

    [Required]
    [MaxLength(30)]
    public string Categoria { get; set; } = string.Empty;

    [Column(TypeName = "decimal(10,2)" )]
    public decimal Preco { get; set; }

    public bool Disponivel { get; set; } = true;
}