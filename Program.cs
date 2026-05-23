using GameLibraryManager.Data;
using GameLibraryManager.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddRazorPages();
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlite("Data Source=GameLibrary.db"));
builder.Services.AddScoped<GameService>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseRouting();
app.UseAuthorization();
app.MapRazorPages();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    db.Database.Migrate();

    if (!db.Games.Any())
    {
        db.Games.AddRange(
            new Game { Name = "The Witcher 3: Wild Hunt", Genre = "RPG", Year = 2015, Developer = "CD Projekt Red", Platform = "PC" },
            new Game { Name = "Elden Ring", Genre = "Action RPG", Year = 2022, Developer = "FromSoftware", Platform = "Multiplatform" },
            new Game { Name = "Portal 2", Genre = "Puzzle", Year = 2011, Developer = "Valve", Platform = "PC" },
            new Game { Name = "Hades", Genre = "Roguelike", Year = 2020, Developer = "Supergiant Games", Platform = "Multiplatform" },
            new Game { Name = "Celeste", Genre = "Platformer", Year = 2018, Developer = "Maddy Makes Games", Platform = "Multiplatform" }
        );
        db.SaveChanges();
    }
}

app.Run();