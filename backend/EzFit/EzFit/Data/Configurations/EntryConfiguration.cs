using EzFit.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EzFit.Data.Configurations
{
    public class EntryConfiguration : IEntityTypeConfiguration<Entry>
    {
        public void Configure(EntityTypeBuilder<Entry> builder)
        {
            builder.Property(e => e.Type)
                .HasConversion<string>()
                .HasMaxLength(20);

            builder.Property(e => e.Title).HasMaxLength(200);

            builder.HasIndex(e => e.ClientId).IsUnique();

            // Columns of the first version. Nothing reads or writes them any more. They stay for one
            // release, so that the previous version can still run on this database; then they can go.
            builder.Property<string?>("RawText");
            builder.Property<string?>("ImagePath");
            builder.Property<string?>("AiRawResponse");
            builder.Property<string?>("Comment");
            builder.Property<DateTime?>("OccurredAt");

            builder.HasOne(e => e.Day)
                .WithMany(d => d.Entries)
                .HasForeignKey(e => e.DayId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
