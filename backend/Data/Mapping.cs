using Backend.Models;

namespace Backend.Data;

/// <summary>Turns database rows into the records the API sends.</summary>
public static class Mapping
{
    public static Player ToModel(this PlayerEntity player) => new(player.Id, player.Nickname, player.ColorId);

    public static Room ToModel(this RoomEntity room) => new(
        room.Code,
        room.Title,
        room.Category,
        room.HostName,
        room.QuestionCount,
        room.SecondsPerQuestion,
        room.MaxPoints,
        room.Status,
        room.Players.OrderBy(p => p.Id).Select(p => p.ToModel()).ToList());

    public static Question ToModel(this QuestionEntity question) =>
        new(question.Id, question.Text, question.Options, question.CorrectIndex);
}
