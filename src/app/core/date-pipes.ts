import { Pipe, PipeTransform } from '@angular/core';
import { formatDuration, formatMonth, formatRange, monthsBetween } from './dates';

@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  transform(start: string, end?: string): string {
    return formatDuration(monthsBetween(start, end));
  }
}

@Pipe({ name: 'month' })
export class MonthPipe implements PipeTransform {
  transform(value: string): string {
    return formatMonth(value);
  }
}

@Pipe({ name: 'range' })
export class RangePipe implements PipeTransform {
  transform(start: string, end?: string): string {
    return formatRange(start, end);
  }
}
