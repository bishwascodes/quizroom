using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Backend.Migrations
{
    /// <inheritdoc />
    public partial class QuizzesAndSessions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Rooms used to hold their own title/settings/questions; now they belong to a quiz.
            // The old rows are sample data only, so clear them (host accounts are kept).
            // SeedData adds the new sample quizzes and rooms when the app starts.
            migrationBuilder.Sql("DELETE FROM \"Players\";");
            migrationBuilder.Sql("DELETE FROM \"Questions\";");
            migrationBuilder.Sql("DELETE FROM \"Rooms\";");

            migrationBuilder.DropForeignKey(
                name: "FK_Questions_Rooms_RoomCode",
                table: "Questions");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Questions",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "Category",
                table: "Rooms");

            migrationBuilder.DropColumn(
                name: "HostName",
                table: "Rooms");

            migrationBuilder.DropColumn(
                name: "MaxPoints",
                table: "Rooms");

            migrationBuilder.DropColumn(
                name: "QuestionCount",
                table: "Rooms");

            migrationBuilder.DropColumn(
                name: "RoomCode",
                table: "Questions");

            migrationBuilder.RenameColumn(
                name: "Title",
                table: "Rooms",
                newName: "CreatedAt");

            migrationBuilder.RenameColumn(
                name: "SecondsPerQuestion",
                table: "Rooms",
                newName: "QuizId");

            migrationBuilder.AddColumn<DateTime>(
                name: "FinishedAt",
                table: "Rooms",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "StartedAt",
                table: "Rooms",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "QuizId",
                table: "Questions",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "FinalScore",
                table: "Players",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "PK_Questions",
                table: "Questions",
                columns: new[] { "QuizId", "Id" });

            migrationBuilder.CreateTable(
                name: "Quizzes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    HostId = table.Column<int>(type: "INTEGER", nullable: false),
                    Title = table.Column<string>(type: "TEXT", nullable: false),
                    Category = table.Column<string>(type: "TEXT", nullable: false),
                    SecondsPerQuestion = table.Column<int>(type: "INTEGER", nullable: false),
                    MaxPoints = table.Column<int>(type: "INTEGER", nullable: false),
                    IsRandomized = table.Column<bool>(type: "INTEGER", nullable: false),
                    Pacing = table.Column<int>(type: "INTEGER", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Quizzes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Quizzes_Hosts_HostId",
                        column: x => x.HostId,
                        principalTable: "Hosts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Rooms_QuizId",
                table: "Rooms",
                column: "QuizId");

            migrationBuilder.CreateIndex(
                name: "IX_Quizzes_HostId",
                table: "Quizzes",
                column: "HostId");

            migrationBuilder.AddForeignKey(
                name: "FK_Questions_Quizzes_QuizId",
                table: "Questions",
                column: "QuizId",
                principalTable: "Quizzes",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Rooms_Quizzes_QuizId",
                table: "Rooms",
                column: "QuizId",
                principalTable: "Quizzes",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Questions_Quizzes_QuizId",
                table: "Questions");

            migrationBuilder.DropForeignKey(
                name: "FK_Rooms_Quizzes_QuizId",
                table: "Rooms");

            migrationBuilder.DropTable(
                name: "Quizzes");

            migrationBuilder.DropIndex(
                name: "IX_Rooms_QuizId",
                table: "Rooms");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Questions",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "FinishedAt",
                table: "Rooms");

            migrationBuilder.DropColumn(
                name: "StartedAt",
                table: "Rooms");

            migrationBuilder.DropColumn(
                name: "QuizId",
                table: "Questions");

            migrationBuilder.DropColumn(
                name: "FinalScore",
                table: "Players");

            migrationBuilder.RenameColumn(
                name: "QuizId",
                table: "Rooms",
                newName: "SecondsPerQuestion");

            migrationBuilder.RenameColumn(
                name: "CreatedAt",
                table: "Rooms",
                newName: "Title");

            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "Rooms",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "HostName",
                table: "Rooms",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "MaxPoints",
                table: "Rooms",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "QuestionCount",
                table: "Rooms",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "RoomCode",
                table: "Questions",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddPrimaryKey(
                name: "PK_Questions",
                table: "Questions",
                columns: new[] { "RoomCode", "Id" });

            migrationBuilder.AddForeignKey(
                name: "FK_Questions_Rooms_RoomCode",
                table: "Questions",
                column: "RoomCode",
                principalTable: "Rooms",
                principalColumn: "Code",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
