import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { over } from 'stompjs';
import ChatRoom from './ChatRoom';

jest.mock('sockjs-client', () => jest.fn());
jest.mock('stompjs', () => ({ over: jest.fn() }));

test('a user can dismiss the empty-message notification and send a valid message', () => {
  const client = {
    connect: jest.fn((headers, onConnected) => onConnected()),
    subscribe: jest.fn(),
    send: jest.fn(),
  };
  over.mockReturnValue(client);
  render(<ChatRoom />);
  fireEvent.change(screen.getByPlaceholderText('Digite seu nome'), { target: { value: 'Teste' } });
  fireEvent.click(screen.getByText('Conectar'));
  client.send.mockClear();
  fireEvent.click(screen.getByText('Enviar'));
  expect(screen.getByText('Campo Vazio')).toBeTruthy();
  expect(client.send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByLabelText('Close'));
  expect(screen.queryByText('Campo Vazio')).toBeNull();
  fireEvent.change(screen.getByPlaceholderText('Digite a mensagem'), { target: { value: 'Olá' } });
  fireEvent.click(screen.getByText('Enviar'));
  expect(client.send).toHaveBeenCalledWith('/app/message', {}, JSON.stringify({ senderName: 'Teste', message: 'Olá', status: 'MESSAGE' }));
});
