using System.ComponentModel.DataAnnotations;

namespace GameLibraryManager.Data
{
    public class Game
    {
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string Genre { get; set; } = string.Empty;

        [Range(1970, 2100)]
        public int Year { get; set; }

        [Required]
        [MaxLength(100)]
        public string Developer { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string Platform { get; set; } = string.Empty;
    }
}
