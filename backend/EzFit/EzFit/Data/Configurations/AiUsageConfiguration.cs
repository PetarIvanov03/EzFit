using EzFit.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EzFit.Data.Configurations
{
    public class AiUsageConfiguration : IEntityTypeConfiguration<AiUsage>
    {
        public void Configure(EntityTypeBuilder<AiUsage> builder)
        {
            // The date is first because the limit for everybody together sums up one day.
            builder.HasKey(u => new { u.Date, u.UserId });
        }
    }
}
