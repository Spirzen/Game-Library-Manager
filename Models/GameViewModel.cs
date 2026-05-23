using System.ComponentModel.DataAnnotations;

namespace GameLibraryManager.Models
{
    public class GameViewModel
    {
        public int Id { get; set; }

        [Required(ErrorMessage = "Укажите название игры")]
        [Display(Name = "Название")]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Укажите жанр")]
        [Display(Name = "Жанр")]
        [MaxLength(50)]
        public string Genre { get; set; } = string.Empty;

        [Required(ErrorMessage = "Укажите год выпуска")]
        [Display(Name = "Год выпуска")]
        [Range(1970, 2100, ErrorMessage = "Год должен быть от 1970 до 2100")]
        public int Year { get; set; } = DateTime.Now.Year;

        [Required(ErrorMessage = "Укажите разработчика")]
        [Display(Name = "Разработчик")]
        [MaxLength(100)]
        public string Developer { get; set; } = string.Empty;

        [Required(ErrorMessage = "Укажите платформу")]
        [Display(Name = "Платформа")]
        [MaxLength(50)]
        public string Platform { get; set; } = string.Empty;
    }
}
