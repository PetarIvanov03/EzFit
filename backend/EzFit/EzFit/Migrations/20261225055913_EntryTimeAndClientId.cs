using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EzFit.Migrations
{
    /// <inheritdoc />
    public partial class EntryTimeAndClientId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<decimal>(
                name: "WeightKg",
                table: "UserProfiles",
                type: "numeric(5,2)",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "numeric(5,2)");

            migrationBuilder.AlterColumn<decimal>(
                name: "HeightCm",
                table: "UserProfiles",
                type: "numeric(5,2)",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "numeric(5,2)");

            migrationBuilder.AlterColumn<string>(
                name: "Gender",
                table: "UserProfiles",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20);

            migrationBuilder.AlterColumn<int>(
                name: "Age",
                table: "UserProfiles",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AddColumn<Guid>(
                name: "ClientId",
                table: "Entries",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<TimeOnly>(
                name: "Time",
                table: "Entries",
                type: "time without time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Entries_ClientId",
                table: "Entries",
                column: "ClientId",
                unique: true);

            // The first version wrote the time the person said ("lunch at 13:00") as if it were UTC,
            // so the clock is right as it stands. Midnight meant that only the date was known.
            migrationBuilder.Sql("""
                UPDATE "Entries"
                SET "Time" = ("OccurredAt" AT TIME ZONE 'UTC')::time(0)
                WHERE "OccurredAt" IS NOT NULL
                  AND ("OccurredAt" AT TIME ZONE 'UTC')::time <> TIME '00:00';
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Entries_ClientId",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "ClientId",
                table: "Entries");

            migrationBuilder.DropColumn(
                name: "Time",
                table: "Entries");

            migrationBuilder.AlterColumn<decimal>(
                name: "WeightKg",
                table: "UserProfiles",
                type: "numeric(5,2)",
                nullable: false,
                defaultValue: 0m,
                oldClrType: typeof(decimal),
                oldType: "numeric(5,2)",
                oldNullable: true);

            migrationBuilder.AlterColumn<decimal>(
                name: "HeightCm",
                table: "UserProfiles",
                type: "numeric(5,2)",
                nullable: false,
                defaultValue: 0m,
                oldClrType: typeof(decimal),
                oldType: "numeric(5,2)",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Gender",
                table: "UserProfiles",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "character varying(20)",
                oldMaxLength: 20,
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "Age",
                table: "UserProfiles",
                type: "integer",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);
        }
    }
}
