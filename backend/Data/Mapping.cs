using Backend.Models;

namespace Backend.Data;

public static class Mapping
{
    public static Player ToModel(this PlayerEntity player) => new(player.Id, player.Nickname, player.ColorId);

    public static HostAccount ToModel(this HostEntity host) => new(host.Id, host.Email, host.DisplayName);

    public static Question ToModel(this QuestionEntity question) =>
        new(question.Id, question.Text, question.Options, question.CorrectIndex);
}
