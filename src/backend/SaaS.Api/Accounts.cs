using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

public class Accounts(DbContextOptions<Accounts> options) : IdentityUserContext<IdentityUser>(options);
