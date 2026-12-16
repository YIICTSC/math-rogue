/* Original firmware used only as a test. No third-party game assets. */
#include <avr/io.h>
#include <util/delay.h>

int main(void) {
    DDRC |= _BV(DDC6) | _BV(DDC7);
    while (1) {
        PORTC = _BV(PORTC6);
        _delay_us(500);
        PORTC = _BV(PORTC7);
        _delay_us(500);
    }
}
