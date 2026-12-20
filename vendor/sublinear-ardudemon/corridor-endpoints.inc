static Corridor gen_corridor(Rect *room1, Rect *room2) {
    Corridor corridor;
    corridor.middle = false;

    // note: +1 and -1 to prevent corridors on the very edge of a room
    if (room1->y < (room2->y + room2->height) && room2->y < (room1->y + room1->height)) { // horizontal joins
        corridor.start.x = (room1->x < room2->x) ? room1->x + room1->width : room1->x;
        corridor.start.y = random(max(room1->y + 1, room2->y), min(room2->y + room2->height, room1->y + room1->height - 1));

        corridor.end.x = (room1->x < room2->x) ? room2->x : room2->x + room2->width;
        corridor.end.y = corridor.start.y;

    } else if (room1->x < (room2->x + room2->width) && room2->x < (room1->x + room1->width)) { // vertical joins
        corridor.start.x = random(max(room1->x + 1, room2->x), min(room2->x + room2->width, room1->x + room1->width - 1));
        corridor.start.y = (room1->y < room2->y) ? room1->y + room1->height : room1->y;

        corridor.end.x = corridor.start.x;
        corridor.end.y = (room1->y < room2->y) ? room2->y : room2->y + room2->height;

    } else { // L-joins
        corridor.start.x = random(room1->x + 1, room1->x + room1->width - 1);
        corridor.start.y = (room1->y < room2->y) ? room1->y + room1->height : room1->y;
        
        corridor.end.x = (room1->x < room2->x) ? room2->x : room2->x + room2->width;
        corridor.end.y = random(room2->y + 1, room2->y + room2->height - 1);
        
        corridor.middle = true;
    }
    
    return corridor;
}
