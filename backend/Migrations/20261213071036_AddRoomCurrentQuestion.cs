using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddRoomCurrentQuestion : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CurrentQuestion",
                table: "Rooms",
                type: "INTEGER",
                nullable: true);

            // Databases seeded before this column existed: match SeedData.
            migrationBuilder.Sql("UPDATE \"Rooms\" SET \"CurrentQuestion\" = 6 WHERE \"Code\" = 'STRT42';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CurrentQuestion",
                table: "Rooms");
        }
    }
}
