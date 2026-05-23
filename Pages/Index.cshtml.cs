using GameLibraryManager.Models;
using GameLibraryManager.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace GameLibraryManager.Pages
{
    public class IndexModel : PageModel
    {
        private readonly GameService _gameService;

        public IndexModel(GameService gameService)
        {
            _gameService = gameService;
        }

        public List<GameViewModel> Games { get; set; } = [];

        public int LibraryTotal { get; set; }

        public int UniqueGenres { get; set; }

        public List<string> AllGenres { get; set; } = [];

        [BindProperty(SupportsGet = true)]
        public string? Search { get; set; }

        [BindProperty(SupportsGet = true)]
        public string? Genre { get; set; }

        public void OnGet()
        {
            var all = _gameService.GetAllGames();
            LibraryTotal = all.Count;
            UniqueGenres = all.Select(g => g.Genre).Distinct(StringComparer.OrdinalIgnoreCase).Count();
            AllGenres = all.Select(g => g.Genre).Distinct(StringComparer.OrdinalIgnoreCase).OrderBy(g => g).ToList();

            var filtered = all.AsEnumerable();

            if (!string.IsNullOrWhiteSpace(Search))
            {
                var q = Search.Trim();
                filtered = filtered.Where(g =>
                    g.Name.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    g.Developer.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    g.Genre.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                    g.Platform.Contains(q, StringComparison.OrdinalIgnoreCase));
            }

            if (!string.IsNullOrWhiteSpace(Genre))
            {
                filtered = filtered.Where(g =>
                    g.Genre.Equals(Genre, StringComparison.OrdinalIgnoreCase));
            }

            Games = filtered.OrderByDescending(g => g.Year).ThenBy(g => g.Name).ToList();
        }

        public IActionResult OnPostDelete(int id)
        {
            _gameService.DeleteGame(id);
            TempData["Toast"] = "Игра удалена из библиотеки";
            return RedirectToPage();
        }
    }
}
